import { common } from '@kit.AbilityKit';
import { LengthMetrics } from '@kit.ArkUI';
import { Device, AutomationRule, HabitatState, HabitatEngine, VoyageEvent } from '../model/HabitatEngine';
import { HabitatStorage } from '../service/HabitatStorage';
import { ExplorationEngine } from '../model/ExplorationEngine';
import { ExplorationRoom } from '../components/ExplorationRoom';

const BG: string = '#0B1420';
const PANEL: string = '#142331';
const LINE: string = '#273846';
const WHITE: string = '#F0F2E8';
const MUTED: string = '#8B9FA9';
const MINT: string = '#A4DFC8';
const PEACH: string = '#F1BD91';

@Entry
@Component
struct Index {
  @State habitat: HabitatState = HabitatEngine.fresh();
  @State tab: number = 0;
  @State panel: string = '';
  @State toast: string = '';
  @State saved: boolean = false;
  @State filter: string = 'all';
  @State draftName: string = '';
  @State draftMetric: string = 'oxygen';
  @State draftOperator: string = 'below';
  @State draftThreshold: number = 19;
  @State draftDevice: string = 'oxygen';
  @State draftOn: boolean = true;
  @State editingId: number = -1;
  @State sceneFloat: number = 0;
  private storage: HabitatStorage | undefined = undefined;
  private timer: number = -1;
  private toastTimer: number = -1;
  private saving: boolean = false;
  private saveAgain: boolean = false;
  private scroll: Scroller = new Scroller();

  aboutToAppear(): void {
    try {
      const context = this.getUIContext().getHostContext() as common.UIAbilityContext;
      this.storage = new HabitatStorage(context);
      try { this.habitat = this.storage.load(); }
      catch (_) {
        this.habitat = HabitatEngine.fresh();
        HabitatEngine.log(this.habitat, '已恢复安全初始状态', '本地存档格式异常，请检查设备与规则设置。', 'alert');
        this.notify('存档异常，已安全恢复初始状态');
      }
      this.persist();
    } catch (_) { this.notify('本地存储暂不可用'); }
    this.timer = setInterval(() => {
      if (this.habitat.running) {
        const next = HabitatEngine.copy(this.habitat); HabitatEngine.step(next); this.commit(next);
      }
    }, 5000);
    this.getUIContext().animateTo({ duration: 2800, iterations: -1, playMode: PlayMode.Alternate,
      curve: Curve.EaseInOut }, () => { this.sceneFloat = -5; });
  }
  aboutToDisappear(): void {
    if (this.timer !== -1) { clearInterval(this.timer); }
    if (this.toastTimer !== -1) { clearTimeout(this.toastTimer); }
    this.persist();
  }
  async persist(): Promise<void> {
    if (!this.storage) { return; }
    if (this.saving) { this.saveAgain = true; return; }
    this.saving = true;
    do {
      this.saveAgain = false;
      try { await this.storage.save(this.habitat); this.saved = true; }
      catch (_) { this.saved = false; this.notify('保存失败，请检查应用存储空间'); }
    } while (this.saveAgain);
    this.saving = false;
  }
  commit(next: HabitatState): void { this.habitat = next; this.saved = false; this.persist(); }
  notify(message: string): void {
    this.toast = message;
    if (this.toastTimer !== -1) { clearTimeout(this.toastTimer); }
    this.toastTimer = setTimeout(() => { this.toast = ''; }, 3000);
  }
  navigate(index: number): void {
    this.tab = index; this.panel = ''; this.filter = 'all'; this.scroll.scrollTo({ xOffset: 0, yOffset: 0 });
  }
  openPanel(name: string): void { this.panel = name; this.scroll.scrollTo({ xOffset: 0, yOffset: 0 }); }
  onBackPress(): boolean {
    if (this.panel !== '') { this.openPanel(''); return true; }
    return false;
  }
  explorationImage(): Resource {
    if (this.habitat.exploration.destination === 'moon') { return $r('app.media.cabin_explore_moon'); }
    if (this.habitat.exploration.destination === 'mars') { return $r('app.media.cabin_explore_mars'); }
    if (this.habitat.exploration.destination === 'saturn') { return $r('app.media.cabin_explore_saturn'); }
    return $r('app.media.cabin_explore_earth');
  }
  exploreMove(spot: string): void {
    const next = HabitatEngine.copy(this.habitat);
    const message = ExplorationEngine.move(next.exploration, spot);
    HabitatEngine.log(next, '小航的舱内漫步', message, 'manual'); this.commit(next);
  }
  exploreTalk(): void {
    const next = HabitatEngine.copy(this.habitat);
    ExplorationEngine.talk(next.exploration); this.commit(next);
  }
  exploreTravel(destination: string): void {
    const next = HabitatEngine.copy(this.habitat);
    const message = ExplorationEngine.travel(next.exploration, destination);
    HabitatEngine.log(next, '星际漫游：抵达' + ExplorationEngine.destination(destination).name, message, 'manual');
    this.commit(next);
  }
  enabledCount(): number { return this.habitat.devices.filter((d: Device) => d.enabled).length; }
  ruleCount(): number { return this.habitat.rules.filter((r: AutomationRule) => r.enabled).length; }
  healthy(): boolean { return this.habitat.oxygen >= 19.5 && this.habitat.temperature <= 28 && this.habitat.temperature >= 18 && this.habitat.battery >= 25 && this.habitat.radiation <= 55; }
  statusText(): string {
    if (this.habitat.oxygen < 19.5) { return '氧气偏低 · 关注呼吸环境'; }
    if (this.habitat.battery < 25) { return '电量偏低 · 建议日照充电'; }
    if (this.habitat.radiation > 55) { return '辐射偏高 · 留意防护设备'; }
    if (this.habitat.temperature > 28 || this.habitat.temperature < 18) { return '温度待调节 · 留意舱内环境'; }
    return '小屋状态良好，安心享受此刻';
  }
  icon(id: string): Resource {
    if (id === 'oxygen') { return $r('app.media.ic_oxygen'); }
    if (id === 'climate') { return $r('app.media.ic_climate'); }
    if (id === 'lights') { return $r('app.media.ic_lights'); }
    if (id === 'garden') { return $r('app.media.ic_garden'); }
    if (id === 'shield') { return $r('app.media.ic_shield'); }
    return $r('app.media.ic_solar');
  }
  metricIcon(id: string): Resource {
    if (id === 'temperature') { return $r('app.media.ic_climate'); }
    if (id === 'battery') { return $r('app.media.ic_battery'); }
    if (id === 'humidity') { return $r('app.media.ic_droplet'); }
    if (id === 'radiation') { return $r('app.media.ic_shield'); }
    return $r('app.media.ic_oxygen');
  }
  operate(id: string): void {
    const next = HabitatEngine.copy(this.habitat); const message = HabitatEngine.toggleDevice(next, id);
    this.commit(next); this.notify(message);
  }
  changeMode(mode: string): void {
    const next = HabitatEngine.copy(this.habitat); HabitatEngine.setMode(next, mode); this.commit(next);
    this.notify('已切换至' + (mode === 'sleep' ? '晚安星河' : mode === 'away' ? '安心离舱' : '温暖日常'));
  }
  changeMetric(metric: string, value: number): void {
    const next = HabitatEngine.copy(this.habitat); HabitatEngine.setMetric(next, metric, value);
    HabitatEngine.log(next, '手动调整环境', HabitatEngine.metricName(metric) + '设为 ' + value.toFixed(1) + HabitatEngine.metricUnit(metric), 'manual');
    const hits = HabitatEngine.evaluate(next); this.commit(next);
    if (hits > 0) { this.notify('环境已更新，' + hits + ' 条规则执行了联动'); }
  }
  trigger(scenario: string): void {
    const next = HabitatEngine.copy(this.habitat); HabitatEngine.scenario(next, scenario); this.commit(next);
    this.notify('事件已注入，设备响应已记录至航行日志');
  }
  toggleRunning(): void {
    const next = HabitatEngine.copy(this.habitat); next.running = !next.running;
    HabitatEngine.log(next, next.running ? '继续环境仿真' : '暂停环境仿真', '设备手动控制与自动规则仍然可用。'); this.commit(next);
  }
  editRule(rule: AutomationRule | undefined): void {
    this.editingId = rule ? rule.id : -1; this.draftName = rule ? rule.name : '';
    this.draftMetric = rule ? rule.metric : 'oxygen'; this.draftOperator = rule ? rule.operator : 'below';
    this.draftThreshold = rule ? rule.threshold : 19; this.draftDevice = rule ? rule.deviceId : 'oxygen';
    this.draftOn = rule ? rule.turnOn : true; this.openPanel('editor');
  }
  saveRule(): void {
    const next = HabitatEngine.copy(this.habitat);
    if (this.editingId < 0 && next.rules.length >= 20) { this.notify('最多保留 20 条规则，请先删除不需要的规则'); return; }
    const rule = new AutomationRule(this.editingId < 0 ? next.nextId++ : this.editingId, this.draftName.trim(),
      this.draftMetric, this.draftOperator, this.draftThreshold, this.draftDevice, this.draftOn);
    const error = HabitatEngine.validateRule(rule); if (error !== '') { this.notify(error); return; }
    const old = next.rules.findIndex((r: AutomationRule) => r.id === this.editingId);
    if (old >= 0) { rule.hits = next.rules[old].hits; rule.enabled = next.rules[old].enabled; next.rules[old] = rule; }
    else { next.rules.push(rule); }
    HabitatEngine.log(next, old >= 0 ? '更新自动规则' : '创建自动规则', rule.name, 'manual');
    HabitatEngine.evaluate(next); this.commit(next); this.openPanel(''); this.notify('规则已保存并立即生效');
  }
  removeRule(): void {
    const next = HabitatEngine.copy(this.habitat); next.rules = next.rules.filter((r: AutomationRule) => r.id !== this.editingId);
    HabitatEngine.log(next, '删除自动规则', this.draftName, 'manual'); this.commit(next); this.openPanel(''); this.notify('规则已删除');
  }

  @Builder
  smallIcon(source: Resource, color: string = MINT, size: number = 22) {
    Image(source).width(size).height(size).fillColor(color).objectFit(ImageFit.Contain)
  }
  @Builder
  capsule(text: string, color: string = MINT) {
    Text(text).fontSize(10).fontWeight(FontWeight.Medium).fontColor(color)
      .padding({ left: 9, right: 9, top: 5, bottom: 5 }).backgroundColor('#1D343A').borderRadius(20)
  }
  @Builder
  sectionTitle(title: string, detail: string, action: () => void) {
    Row() {
      Text(title).fontSize(19).fontWeight(FontWeight.Bold).fontColor(WHITE).layoutWeight(1)
      if (detail !== '') {
        Row({ space: 3 }) { Text(detail).fontSize(11).fontColor(MUTED); this.smallIcon($r('app.media.ic_arrow'), MUTED, 13) }
          .onClick(action).padding({ top: 8, bottom: 8 })
      }
    }.width('100%').margin({ bottom: 14 })
  }
  @Builder
  header() {
    Row({ space: 10 }) {
      Row() { this.smallIcon($r('app.media.ic_orbit'), MINT, 26) }.width(43).height(43)
        .justifyContent(FlexAlign.Center).borderRadius(15).backgroundColor('#1B3339')
      Column({ space: 3 }) {
        Text('星际小屋').fontSize(23).fontWeight(FontWeight.Bold).fontColor(WHITE).letterSpacing(1)
        Text('LITTLE ORBIT  /  曙光号').fontSize(9).letterSpacing(1.2).fontColor(MUTED)
      }.alignItems(HorizontalAlign.Start).layoutWeight(1)
      Button({ type: ButtonType.Circle }) {
        Stack({ alignContent: Alignment.TopEnd }) {
          this.smallIcon($r('app.media.ic_bell'), WHITE, 21)
          Circle().width(5).height(5).fill(PEACH).offset({ x: 2, y: -1 })
        }
      }.width(41).height(41).backgroundColor(PANEL).onClick(() => { this.navigate(3); this.filter = 'alert'; })
    }.width('100%').padding({ top: 14, bottom: 23 })
  }
  @Builder
  hero() {
    Column() {
      Column({ space: 7 }) {
        Text(this.habitat.daylight ? '星河很远，家就在眼前。' : '今夜，让星河伴你好眠。')
          .fontSize(24).fontWeight(FontWeight.Bold).fontColor(WHITE).letterSpacing(-.3)
        Text('在浩瀚宇宙里，照顾好自己的小小日常。').fontSize(11).fontColor(MUTED)
      }.width('100%').alignItems(HorizontalAlign.Start).margin({ bottom: 19 })
      Stack({ alignContent: Alignment.Bottom }) {
        Stack({ alignContent: Alignment.TopStart }) {
          Image(this.explorationImage()).width('100%').height('100%').objectFit(ImageFit.Fill)
          Image($r('app.media.astronaut_idle')).width('13%').height('21.7%').objectFit(ImageFit.Fill)
            .position({ x: (ExplorationEngine.spot(this.habitat.exploration.spot).x * 100 - 6.5) + '%',
              y: (ExplorationEngine.spot(this.habitat.exploration.spot).y * 100 - 21.4) + '%' })
        }.width('100%').height(300).translate({ y: this.sceneFloat })
          .opacity(this.habitat.daylight ? 1 : 0.76).onClick(() => { this.openPanel('exploration'); })
        Column() {
          Row() {
            Row({ space: 5 }) {
              Circle().width(5).height(5).fill(this.habitat.running ? MINT : PEACH)
              Text(this.habitat.running ? 'LIVE · 生活舱在线' : 'PAUSED · 时光暂停').fontSize(9).fontColor(WHITE).letterSpacing(.4)
            }.padding({ top: 7, bottom: 7, left: 10, right: 10 }).backgroundColor('#B30E202B').borderRadius(20)
            Blank()
            Button() { this.smallIcon(this.habitat.daylight ? $r('app.media.ic_solar') : $r('app.media.ic_moon'), PEACH, 16) }
              .width(31).height(31).backgroundColor('#B3162834').borderRadius(11).onClick(() => {
                const next = HabitatEngine.copy(this.habitat); next.daylight = !next.daylight;
                HabitatEngine.log(next, next.daylight ? '切换至日照区' : '切换至地影区', '太阳能充电随日照状态变化。', 'manual'); this.commit(next);
              })
          }
          Blank()
          Row({ space: 8 }) {
            this.smallIcon($r('app.media.ic_orbit'), MINT, 17)
            Column({ space: 4 }) {
              Text('曙光号 · 生活舱 01').fontSize(12).fontColor(WHITE).fontWeight(FontWeight.Medium)
              Text(ExplorationEngine.destination(this.habitat.exploration.destination).name + '观景  /  点点小屋，和小航去探索').fontSize(9).fontColor('#B1C6CC')
            }.alignItems(HorizontalAlign.Start).layoutWeight(1)
            Text(HabitatEngine.time(this.habitat)).fontSize(21).fontColor(WHITE).fontWeight(FontWeight.Lighter)
          }.padding(14).width('100%').backgroundColor('#D9122531').borderRadius(16)
        }.width('100%').height(300).padding(13)
      }.width('100%').height(300).clip(true).borderRadius(23).border({ width: 1, color: '#28404B' })
      Row({ space: 7 }) {
        Circle().width(5).height(5).fill(this.healthy() ? MINT : PEACH)
        Text(this.statusText()).fontSize(10).fontColor(this.healthy() ? '#A9C7B9' : PEACH).layoutWeight(1)
        Text('自动守护 ' + this.ruleCount()).fontSize(10).fontColor(MUTED)
      }.padding({ top: 14, bottom: 24 }).width('100%')
      Row({ space: 12 }) {
        Image($r('app.media.ic_orbit')).width(29).height(29).fillColor(MINT)
        Column({ space: 6 }) {
          Text('和小航去漫游').fontSize(16).fontColor(WHITE).fontWeight(FontWeight.Medium)
          Text('在小屋里走走，去看看不同的星球').fontSize(10).fontColor(MUTED)
        }.alignItems(HorizontalAlign.Start).layoutWeight(1)
        this.smallIcon($r('app.media.ic_arrow'), MINT, 18)
      }.width('100%').padding(17).backgroundColor('#1A343C').borderRadius(18)
        .border({ width: 1, color: '#466D69' }).margin({ bottom: 25 })
        .onClick(() => { this.openPanel('exploration'); })
    }
  }
  @Builder
  metricCard(label: string, value: string, unit: string, source: Resource, color: string, detail: string) {
    Column({ space: 9 }) {
      Row() { this.smallIcon(source, color, 18); Blank(); Text(label).fontSize(10).fontColor('#A9BBC0') }.width('100%')
      Row({ space: 3 }) {
        Text(value).fontSize(28).fontWeight(FontWeight.Medium).fontColor(WHITE)
        Text(unit).fontSize(11).fontColor(MUTED).margin({ top: 10 })
      }.width('100%')
      Row({ space: 4 }) { Circle().width(4).height(4).fill(color); Text(detail).fontSize(9).fontColor(color) }.width('100%')
    }.padding(14).width('100%').height(125).backgroundColor(PANEL).borderRadius(18).border({ width: 1, color: LINE })
  }
  @Builder
  modeCard(id: string, title: string, detail: string, source: Resource) {
    Column({ space: 9 }) {
      this.smallIcon(source, this.habitat.mode === id ? MINT : MUTED, 23)
      Text(title).fontSize(12).fontColor(this.habitat.mode === id ? WHITE : '#A4B4BB').fontWeight(FontWeight.Medium)
      Text(detail).fontSize(8).fontColor(MUTED)
    }.layoutWeight(1).height(110).justifyContent(FlexAlign.Center).backgroundColor(this.habitat.mode === id ? '#1D383B' : PANEL)
      .borderRadius(17).border({ width: 1, color: this.habitat.mode === id ? '#6B9E8E' : LINE }).onClick(() => { this.changeMode(id); })
  }
  @Builder
  quickDevice(device: Device) {
    Column({ space: 13 }) {
      Row() {
        this.smallIcon(this.icon(device.id), device.enabled ? MINT : MUTED, 22); Blank()
        Toggle({ type: ToggleType.Switch, isOn: device.enabled }).selectedColor('#76B99F').switchPointColor(WHITE)
          .width(34).height(19).onChange((value: boolean) => { if (value !== device.enabled) { this.operate(device.id); } })
      }.width('100%')
      Row() {
        Text(device.name).fontSize(13).fontColor(WHITE).layoutWeight(1)
        Text(device.enabled ? '运行中' : '已关闭').fontSize(9).fontColor(device.enabled ? MINT : MUTED)
      }.width('100%')
    }.padding(16).layoutWeight(1).height(101).backgroundColor(PANEL).borderRadius(17).border({ width: 1, color: LINE })
  }
  @Builder
  overview() {
    this.hero()
    this.sectionTitle('生活舱环境', '调节环境', () => { this.openPanel('simulation'); })
    GridRow({ columns: 3, gutter: 9 }) {
      GridCol() { this.metricCard('氧气', this.habitat.oxygen.toFixed(1), '%', $r('app.media.ic_oxygen'), this.habitat.oxygen >= 19.5 ? MINT : PEACH, this.habitat.oxygen >= 19.5 ? '呼吸舒畅' : '浓度偏低') }
      GridCol() { this.metricCard('温度', this.habitat.temperature.toFixed(1), '℃', $r('app.media.ic_climate'), PEACH, this.habitat.temperature >= 18 && this.habitat.temperature <= 28 ? '温暖适宜' : '需要调节') }
      GridCol() { this.metricCard('电量', Math.round(this.habitat.battery).toString(), '%', $r('app.media.ic_battery'), this.habitat.battery >= 25 ? '#B8CBEA' : PEACH, this.habitat.battery >= 25 ? '能量充足' : '储备不足') }
    }.width('100%').margin({ bottom: 25 })
    this.sectionTitle('此刻的生活方式', '', () => {})
    Row({ space: 9 }) {
      this.modeCard('home', '温暖日常', '把生活调到舒适', $r('app.media.ic_solar'))
      this.modeCard('sleep', '晚安星河', '留一片安静星空', $r('app.media.ic_moon'))
      this.modeCard('away', '安心离舱', '小屋替你照看', $r('app.media.ic_shield'))
    }.width('100%').margin({ bottom: 25 })
    this.sectionTitle('小屋里的伙伴', '全部设备', () => { this.navigate(1); })
    Row({ space: 10 }) { this.quickDevice(HabitatEngine.device(this.habitat, 'oxygen')); this.quickDevice(HabitatEngine.device(this.habitat, 'lights')) }.margin({ bottom: 23 })
    Row({ space: 12 }) {
      Row() { this.smallIcon($r('app.media.ic_flask'), PEACH, 21) }.width(43).height(43).justifyContent(FlexAlign.Center).backgroundColor('#3B3330').borderRadius(14)
      Column({ space: 5 }) {
        Text('来一场太空小实验').fontSize(13).fontWeight(FontWeight.Medium).fontColor(WHITE)
        Text('改变环境，看看小屋如何照顾你').fontSize(10).fontColor(MUTED)
      }.layoutWeight(1).alignItems(HorizontalAlign.Start)
      this.smallIcon($r('app.media.ic_arrow'), PEACH, 17)
    }.width('100%').padding(15).borderRadius(18).backgroundColor('#1E292F').border({ width: 1, color: '#39403F' })
      .onClick(() => { this.openPanel('simulation'); })
    Row({ space: 5 }) {
      this.smallIcon($r('app.media.ic_check'), MUTED, 11)
      Text(this.saved ? '日常已妥善保存 · 下次见，依然是熟悉的小屋' : '正在保存这段星际日常…').fontSize(9).fontColor(MUTED)
    }.width('100%').justifyContent(FlexAlign.Center).margin({ top: 25, bottom: 12 })
  }
  @Builder
  pageHeading(english: string, title: string, subtitle: string) {
    Text(english).fontSize(9).fontColor(MINT).letterSpacing(2).margin({ bottom: 9 })
    Text(title).fontSize(29).fontWeight(FontWeight.Bold).fontColor(WHITE).margin({ bottom: 8 })
    Text(subtitle).fontSize(11).fontColor(MUTED).lineHeight(19).margin({ bottom: 23 })
  }
  @Builder
  devicePage() {
    this.pageHeading('CABIN COMPANIONS', '小屋里的伙伴', '每一台设备，都在认真照顾你的星际日常。')
    Row({ space: 12 }) {
      this.smallIcon($r('app.media.ic_bolt'), PEACH, 23)
      Column({ space: 5 }) {
        Text('当前总功率').fontSize(10).fontColor(MUTED)
        Text(HabitatEngine.power(this.habitat) + ' W').fontSize(29).fontColor(WHITE)
      }.alignItems(HorizontalAlign.Start).layoutWeight(1)
      Column({ space: 8 }) {
        this.capsule(this.enabledCount() + ' / 6 台运行中')
        Text(this.habitat.daylight && HabitatEngine.device(this.habitat, 'solar').enabled ? '太阳能输入 360 W' : '太阳能暂无输入').fontSize(10).fontColor(MUTED)
      }.alignItems(HorizontalAlign.End)
    }.width('100%').padding(19).backgroundColor('#1B3038').borderRadius(20).margin({ bottom: 20 })
    ForEach(this.habitat.devices, (device: Device) => {
      Row({ space: 14 }) {
        Row() { this.smallIcon(this.icon(device.id), device.enabled ? MINT : MUTED, 25) }.width(51).height(54)
          .justifyContent(FlexAlign.Center).backgroundColor(device.enabled ? '#24403F' : '#1D2D3A').borderRadius(16)
        Column({ space: 6 }) {
          Text(device.name).fontSize(16).fontWeight(FontWeight.Medium).fontColor(WHITE)
          Text(device.subtitle).fontSize(10).fontColor(MUTED)
          Text(device.id === 'solar' ? (this.habitat.daylight && device.enabled ? '正在收集恒星能量' : '等待日照与设备开启') :
            (device.enabled ? device.watts + ' W · 稳定运行' : '待机 · 0 W')).fontSize(9).fontColor(device.enabled ? MINT : MUTED)
        }.alignItems(HorizontalAlign.Start).layoutWeight(1)
        Toggle({ type: ToggleType.Switch, isOn: device.enabled }).width(40).height(23).selectedColor('#76B99F').switchPointColor(WHITE)
          .onChange((value: boolean) => { if (value !== device.enabled) { this.operate(device.id); } })
      }.padding(17).width('100%').backgroundColor(PANEL).borderRadius(19).border({ width: 1, color: LINE }).margin({ bottom: 11 })
    }, (device: Device) => device.id)
    Text('自动规则会同步响应手动操作；可前往「规则」调整。').fontSize(10).fontColor(MUTED).lineHeight(19).margin({ top: 9, bottom: 15 })
  }
  @Builder
  chip(text: string, active: boolean, action: () => void) {
    Text(text).fontSize(11).fontColor(active ? MINT : MUTED).padding({ left: 13, right: 13, top: 9, bottom: 9 })
      .backgroundColor(active ? '#213C3E' : PANEL).borderRadius(11).border({ width: 1, color: active ? '#4B756A' : LINE }).onClick(action)
  }
  @Builder
  rulePage() {
    this.pageHeading('GENTLE AUTOMATION', '让小屋懂你', '把关心写成规则，让舒适自然发生。')
    Row() {
      Column({ space: 6 }) {
        Text(this.ruleCount() + ' 条规则正在守护').fontSize(14).fontColor(WHITE)
        Text('条件满足时，设备会自动响应').fontSize(10).fontColor(MUTED)
      }.alignItems(HorizontalAlign.Start).layoutWeight(1)
      Button('+ 新规则').height(35).fontSize(11).padding({ left: 12, right: 12 }).backgroundColor(MINT).fontColor('#102C2B')
        .borderRadius(12).onClick(() => { this.editRule(undefined); })
    }.width('100%').margin({ bottom: 19 })
    if (this.habitat.rules.length === 0) { Text('第一条关心，由你写下。点击「新规则」开始。').fontColor(MUTED).fontSize(13).padding({ top: 30, bottom: 30 }) }
    ForEach(this.habitat.rules, (rule: AutomationRule) => {
      Column({ space: 15 }) {
        Row({ space: 9 }) {
          this.smallIcon(this.metricIcon(rule.metric), rule.enabled ? MINT : MUTED, 21)
          Text(rule.name).fontSize(15).fontColor(WHITE).fontWeight(FontWeight.Medium).layoutWeight(1)
          Toggle({ type: ToggleType.Switch, isOn: rule.enabled }).width(35).height(20).selectedColor('#76B99F').switchPointColor(WHITE)
            .onChange((value: boolean) => {
              if (value !== rule.enabled) {
                const next = HabitatEngine.copy(this.habitat); const target = next.rules.find((r: AutomationRule) => r.id === rule.id);
                if (target) { target.enabled = value; }
                HabitatEngine.log(next, value ? '启用规则' : '暂停规则', rule.name, 'manual'); HabitatEngine.evaluate(next); this.commit(next);
              }
            })
        }.width('100%')
        Column({ space: 8 }) {
          Row({ space: 9 }) {
            Text('当').fontSize(11).fontColor(MUTED)
            Text(HabitatEngine.metricName(rule.metric) + (rule.operator === 'below' ? '低于 ' : '高于 ') + rule.threshold + HabitatEngine.metricUnit(rule.metric)).fontSize(12).fontColor('#D3DED7')
          }.width('100%')
          Row({ space: 9 }) {
            Text('就').fontSize(11).fontColor(MUTED)
            Text((rule.turnOn ? '开启' : '关闭') + HabitatEngine.device(this.habitat, rule.deviceId).name).fontSize(12).fontColor(MINT)
          }.width('100%')
        }.padding(13).width('100%').backgroundColor('#0E1D28').borderRadius(12)
        Row() {
          Text(rule.enabled ? '已执行 ' + rule.hits + ' 次' : '规则已暂停').fontSize(10).fontColor(MUTED).layoutWeight(1)
          Row({ space: 3 }) { Text('编辑规则').fontSize(10).fontColor(PEACH); this.smallIcon($r('app.media.ic_arrow'), PEACH, 12) }
            .padding({ top: 5, bottom: 5 }).onClick(() => { this.editRule(rule); })
        }.width('100%')
      }.padding(17).width('100%').backgroundColor(PANEL).borderRadius(20).border({ width: 1, color: LINE }).margin({ bottom: 13 })
    }, (rule: AutomationRule) => rule.id.toString())
    Text('规则按列表顺序执行；冲突时后执行的规则优先。阈值为严格高于或低于，等于时不触发。').fontSize(10).fontColor(MUTED).lineHeight(19).margin({ top: 5, bottom: 15 })
  }
  @Builder
  journalPage() {
    this.pageHeading('OUR ORBITAL DAYS', '航行中的小事', '每一次响应，都在留下被照顾的痕迹。')
    Row({ space: 13 }) {
      Column({ space: 5 }) { Text(this.habitat.elapsed.toString()).fontSize(29).fontColor(WHITE); Text('已仿真分钟').fontSize(10).fontColor(MUTED) }.layoutWeight(1)
      Column({ space: 5 }) { Text(this.habitat.rules.reduce((sum: number, r: AutomationRule) => sum + r.hits, 0).toString()).fontSize(29).fontColor(MINT); Text('自动守护次数').fontSize(10).fontColor(MUTED) }.layoutWeight(1)
      Column({ space: 5 }) { Text(this.habitat.events.filter((e: VoyageEvent) => e.type === 'alert').length.toString()).fontSize(29).fontColor(PEACH); Text('已记录提醒').fontSize(10).fontColor(MUTED) }.layoutWeight(1)
    }.width('100%').padding({ top: 19, bottom: 19 }).backgroundColor(PANEL).borderRadius(19).margin({ bottom: 19 })
    Row({ space: 7 }) {
      this.chip('全部', this.filter === 'all', () => { this.filter = 'all'; })
      this.chip('自动联动', this.filter === 'rule', () => { this.filter = 'rule'; })
      this.chip('环境提醒', this.filter === 'alert', () => { this.filter = 'alert'; })
      this.chip('手动操作', this.filter === 'manual', () => { this.filter = 'manual'; })
    }.width('100%').margin({ bottom: 23 })
    if (this.habitat.events.filter((e: VoyageEvent) => this.filter === 'all' || e.type === this.filter).length === 0) {
      Column({ space: 12 }) {
        this.smallIcon($r('app.media.ic_log'), MUTED, 35)
        Text('这一页，还等着新的故事').fontSize(16).fontColor(WHITE)
        Text('设备操作与环境事件会自动记录在这里。').fontSize(11).fontColor(MUTED)
      }.width('100%').padding({ top: 40, bottom: 40 })
    }
    ForEach(this.habitat.events.filter((e: VoyageEvent) => this.filter === 'all' || e.type === this.filter), (event: VoyageEvent) => {
      Row({ space: 13 }) {
        Column({ space: 8 }) { Circle().width(8).height(8).fill(event.type === 'alert' ? PEACH : event.type === 'rule' ? MINT : '#8CA6BF'); Rect().width(1).height(60).fill(LINE) }.width(10)
        Column({ space: 7 }) {
          Row() { Text(event.title).fontSize(14).fontColor(WHITE).fontWeight(FontWeight.Medium).layoutWeight(1); Text(event.time).fontSize(10).fontColor(MUTED) }.width('100%')
          Text(event.detail).fontSize(11).fontColor(MUTED).lineHeight(19)
          Text(event.type === 'rule' ? '自动联动' : event.type === 'alert' ? '环境提醒' : event.type === 'manual' ? '手动操作' : '小屋记录').fontSize(9).fontColor(event.type === 'alert' ? PEACH : '#7FAE9C')
        }.alignItems(HorizontalAlign.Start).layoutWeight(1).padding({ bottom: 19 })
      }.width('100%').alignItems(VerticalAlign.Top)
    }, (event: VoyageEvent) => event.id.toString())
    Text('保存最近 100 条记录 · 时间为生活舱仿真时间').fontSize(10).fontColor(MUTED).margin({ top: 12, bottom: 20 })
  }
  @Builder
  navItem(index: number, title: string, source: Resource) {
    Column({ space: 5 }) {
      this.smallIcon(source, this.tab === index ? MINT : '#687F8C', 21)
      Text(title).fontSize(10).fontWeight(this.tab === index ? FontWeight.Medium : FontWeight.Regular).fontColor(this.tab === index ? MINT : '#687F8C')
      Circle().width(3).height(3).fill(this.tab === index ? MINT : Color.Transparent)
    }.layoutWeight(1).height(64).justifyContent(FlexAlign.Center).onClick(() => { this.navigate(index); })
  }
  @Builder
  bottomBar() {
    Row() {
      this.navItem(0, '小屋', $r('app.media.ic_home')); this.navItem(1, '设备', $r('app.media.ic_devices'))
      this.navItem(2, '规则', $r('app.media.ic_rules')); this.navItem(3, '日志', $r('app.media.ic_log'))
    }.width('100%').height(73).backgroundColor('#F20E1B27').border({ width: { top: 1 }, color: LINE })
  }
  @Builder
  sliderControl(metric: string, min: number, max: number, step: number) {
    Column({ space: 8 }) {
      Row({ space: 8 }) {
        this.smallIcon(this.metricIcon(metric), MINT, 18); Text(HabitatEngine.metricName(metric)).fontSize(13).fontColor(WHITE).layoutWeight(1)
        Text(HabitatEngine.value(this.habitat, metric).toFixed(1) + HabitatEngine.metricUnit(metric)).fontSize(15).fontColor(MINT)
      }.width('100%')
      Slider({ value: HabitatEngine.value(this.habitat, metric), min: min, max: max, step: step })
        .selectedColor(MINT).trackColor('#30434D').blockColor(WHITE).blockSize({ width: 17, height: 17 })
        .onChange((value: number, mode: SliderChangeMode) => { if (mode === SliderChangeMode.End || mode === SliderChangeMode.Click) { this.changeMetric(metric, value); } })
      Row() { Text(min + HabitatEngine.metricUnit(metric)).fontSize(9).fontColor(MUTED); Blank(); Text(max + HabitatEngine.metricUnit(metric)).fontSize(9).fontColor(MUTED) }.width('100%')
    }.padding(15).backgroundColor(PANEL).borderRadius(16).width('100%').margin({ bottom: 11 })
  }
  @Builder
  scenarioCard(id: string, title: string, detail: string, source: Resource) {
    Column({ space: 8 }) { this.smallIcon(source, PEACH, 23); Text(title).fontSize(13).fontColor(WHITE); Text(detail).fontSize(9).fontColor(MUTED) }
      .width('100%').height(103).justifyContent(FlexAlign.Center).backgroundColor(PANEL).borderRadius(16).border({ width: 1, color: LINE }).onClick(() => { this.trigger(id); })
  }
  @Builder
  simulationPanel() {
    this.pageHeading('A LITTLE SPACE EXPERIMENT', '太空小实验', '拨动环境的旋钮，看小屋如何做出回应。')
    Row({ space: 10 }) {
      this.smallIcon(this.habitat.running ? $r('app.media.ic_pause') : $r('app.media.ic_play'), MINT, 18)
      Column({ space: 5 }) {
        Text(this.habitat.running ? '环境仿真进行中' : '环境仿真已暂停').fontSize(13).fontColor(WHITE)
        Text('每 5 秒推进 1 分钟，调节时可先暂停').fontSize(10).fontColor(MUTED)
      }.alignItems(HorizontalAlign.Start).layoutWeight(1)
      Button(this.habitat.running ? '暂停' : '继续').height(32).fontSize(11).fontColor(MINT).backgroundColor('#28423F').borderRadius(10).onClick(() => { this.toggleRunning(); })
    }.width('100%').padding(15).backgroundColor(PANEL).borderRadius(17).margin({ bottom: 18 })
    this.sectionTitle('改变一点环境', '', () => {})
    this.sliderControl('oxygen', 0, 30, 0.1); this.sliderControl('temperature', 5, 45, 0.5)
    this.sliderControl('battery', 0, 100, 1); this.sliderControl('humidity', 0, 100, 1); this.sliderControl('radiation', 0, 100, 1)
    Row() {
      Text('轨道日照').fontSize(13).fontColor(WHITE).layoutWeight(1)
      this.chip('日照区', this.habitat.daylight, () => { const next = HabitatEngine.copy(this.habitat); next.daylight = true; this.commit(next); })
      Blank().width(8)
      this.chip('地影区', !this.habitat.daylight, () => { const next = HabitatEngine.copy(this.habitat); next.daylight = false; this.commit(next); })
    }.width('100%').margin({ top: 5, bottom: 26 })
    this.sectionTitle('来点小小的意外', '', () => {})
    GridRow({ columns: 2, gutter: 10 }) {
      GridCol() { this.scenarioCard('oxygen', '氧气泄漏演练', '氧气降至 17.5%', $r('app.media.ic_oxygen')) }
      GridCol() { this.scenarioCard('heat', '恒星升温', '舱温升至 32℃', $r('app.media.ic_climate')) }
      GridCol() { this.scenarioCard('eclipse', '漫长地影', '夜间低电量 18%', $r('app.media.ic_moon')) }
      GridCol() { this.scenarioCard('storm', '太阳风暴', '辐射指数升至 82', $r('app.media.ic_shield')) }
    }.width('100%').margin({ bottom: 20 })
    Button('快进 10 分钟').width('100%').height(47).backgroundColor(MINT).fontColor('#152C2A').fontSize(13).borderRadius(15).onClick(() => {
      const next = HabitatEngine.copy(this.habitat); HabitatEngine.step(next, 10);
      HabitatEngine.log(next, '时间快进', '已逐分钟计算 10 分钟的环境变化与规则响应。'); this.commit(next); this.notify('已推进 10 分钟');
    })
    Text('所有传感器与轨道信息均为本地仿真。设备开关会影响后续环境与耗电，联动结果可在航行日志查看。').fontSize(10).fontColor(MUTED).lineHeight(19).margin({ top: 15, bottom: 25 })
  }
  @Builder
  formLabel(title: string) { Text(title).fontSize(13).fontColor(WHITE).fontWeight(FontWeight.Medium).margin({ top: 20, bottom: 12 }) }
  @Builder
  editorPanel() {
    this.pageHeading('WRITE A LITTLE CARE', this.editingId < 0 ? '写下一条关心' : '调整这份关心', '选择条件与动作，小屋会替你记得。')
    TextInput({ text: this.draftName, placeholder: '给规则起个名字，比如「呼吸守护」' }).fontSize(13).fontColor(WHITE).placeholderColor(MUTED)
      .height(49).backgroundColor(PANEL).borderRadius(13).maxLength(20).onChange((value: string) => { this.draftName = value; })
    this.formLabel('01  当环境发生变化')
    Flex({ wrap: FlexWrap.Wrap, space: { main: LengthMetrics.vp(8), cross: LengthMetrics.vp(8) } }) {
      ForEach(['oxygen', 'temperature', 'battery', 'humidity', 'radiation'], (metric: string) => {
        this.chip(HabitatEngine.metricName(metric), this.draftMetric === metric, () => {
          this.draftMetric = metric; this.draftThreshold = metric === 'oxygen' ? 19 : metric === 'temperature' ? 26 : 30;
        })
      })
    }.width('100%')
    Row({ space: 8 }) {
      this.chip('低于', this.draftOperator === 'below', () => { this.draftOperator = 'below'; })
      this.chip('高于', this.draftOperator === 'above', () => { this.draftOperator = 'above'; }); Blank()
      Text(this.draftThreshold.toFixed(1) + HabitatEngine.metricUnit(this.draftMetric)).fontSize(24).fontColor(MINT)
    }.width('100%').margin({ top: 18, bottom: 8 })
    Slider({ value: this.draftThreshold, min: this.draftMetric === 'temperature' ? 5 : 0,
      max: this.draftMetric === 'oxygen' ? 30 : this.draftMetric === 'temperature' ? 45 : 100, step: 0.5 })
      .selectedColor(MINT).trackColor(LINE).blockColor(WHITE).onChange((value: number) => { this.draftThreshold = value; })
    this.formLabel('02  就帮我控制设备')
    GridRow({ columns: 3, gutter: 9 }) {
      ForEach(this.habitat.devices, (device: Device) => {
        GridCol() {
          Column({ space: 9 }) { this.smallIcon(this.icon(device.id), this.draftDevice === device.id ? MINT : MUTED, 25); Text(device.name).fontSize(11).fontColor(WHITE) }
            .width('100%').height(84).justifyContent(FlexAlign.Center).backgroundColor(this.draftDevice === device.id ? '#23403E' : PANEL).borderRadius(14)
            .border({ width: 1, color: this.draftDevice === device.id ? '#6B9E8E' : LINE }).onClick(() => { this.draftDevice = device.id; })
        }
      }, (device: Device) => device.id)
    }.width('100%')
    Row({ space: 10 }) {
      this.chip('自动开启', this.draftOn, () => { this.draftOn = true; }); this.chip('自动关闭', !this.draftOn, () => { this.draftOn = false; })
    }.width('100%').margin({ top: 17, bottom: 25 })
    Text('当' + HabitatEngine.metricName(this.draftMetric) + (this.draftOperator === 'below' ? '低于 ' : '高于 ') + this.draftThreshold +
      HabitatEngine.metricUnit(this.draftMetric) + '，就' + (this.draftOn ? '开启' : '关闭') + HabitatEngine.device(this.habitat, this.draftDevice).name + '。')
      .fontSize(12).fontColor('#BACEC5').lineHeight(21).margin({ bottom: 20 })
    Button('保存这条规则').width('100%').height(48).backgroundColor(MINT).fontColor('#152C2A').fontSize(14).fontWeight(FontWeight.Medium)
      .borderRadius(14).onClick(() => { this.saveRule(); })
    if (this.editingId >= 0) {
      Button('删除规则').width('100%').height(45).backgroundColor(Color.Transparent).fontColor(PEACH).fontSize(12).margin({ top: 7 }).onClick(() => {
        this.getUIContext().showAlertDialog({ title: '删除「' + this.draftName + '」？', message: '删除后规则将停止守护，你可以随时重新创建。',
          primaryButton: { value: '保留', action: () => {} }, secondaryButton: { value: '删除', fontColor: '#B65D43', action: () => { this.removeRule(); } } });
      })
    }
    Text('规则保存在本机，关闭应用后仍会保留。环境仿真在应用页面运行时推进。').fontSize(10).fontColor(MUTED).lineHeight(19).margin({ top: 18, bottom: 25 })
  }
  build() {
    Stack({ alignContent: Alignment.Bottom }) {
      Column() {
        if (this.panel !== '') {
          Row({ space: 10 }) {
            Button({ type: ButtonType.Circle }) { this.smallIcon($r('app.media.ic_close'), WHITE, 19) }
              .width(39).height(39).backgroundColor(PANEL).onClick(() => { this.openPanel(''); })
            Text(this.panel === 'editor' ? '自动规则' : this.panel === 'exploration' ? '星际漫游' : '环境实验室').fontSize(13).fontColor(MUTED); Blank()
            this.smallIcon($r('app.media.ic_orbit'), '#557B7D', 25)
          }.width('100%').padding({ left: 22, right: 22, top: 12, bottom: 19 })
        }
        Scroll(this.scroll) {
          Column() {
            if (this.panel === 'exploration') {
              ExplorationRoom({ exploration: this.habitat.exploration,
                onMove: (spot: string) => { this.exploreMove(spot); },
                onTalk: () => { this.exploreTalk(); },
                onTravel: (destination: string) => { this.exploreTravel(destination); } })
            }
            else if (this.panel === 'simulation') { this.simulationPanel() }
            else if (this.panel === 'editor') { this.editorPanel() }
            else {
              this.header()
              if (this.tab === 0) { this.overview() } else if (this.tab === 1) { this.devicePage() }
              else if (this.tab === 2) { this.rulePage() } else { this.journalPage() }
            }
          }.width('100%').alignItems(HorizontalAlign.Start).padding({ left: 22, right: 22, bottom: 16 })
        }.layoutWeight(1).width('100%').scrollBar(BarState.Off).edgeEffect(EdgeEffect.Spring)
        if (this.panel === '') { this.bottomBar() }
      }.width('100%').height('100%').backgroundColor(BG)
      if (this.toast !== '') {
        Text(this.toast).fontSize(12).fontColor('#16332F').lineHeight(19).textAlign(TextAlign.Center)
          .padding({ left: 19, right: 19, top: 12, bottom: 12 }).backgroundColor('#F2BDE7D2').borderRadius(17).width('86%')
          .margin({ bottom: this.panel === '' ? 91 : 30 }).shadow({ radius: 15, color: '#44000000', offsetY: 5 })
      }
    }.width('100%').height('100%')
  }
}
