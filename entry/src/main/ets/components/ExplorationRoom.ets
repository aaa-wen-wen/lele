import { CabinSpot, Destination, ExplorationEngine, ExplorationState } from '../model/ExplorationEngine';

const INK: string = '#F0F2E8';
const DIM: string = '#8B9FA9';
const GREEN: string = '#A4DFC8';
const ORANGE: string = '#F1BD91';

// Render positions are transient. Only completed movements are committed to the saved domain state.
@Component
export struct ExplorationRoom {
  @Prop @Watch('syncLocation') exploration: ExplorationState = ExplorationEngine.fresh();
  onMove: (spot: string) => void = () => {};
  onTalk: () => void = () => {};
  onTravel: (destination: string) => void = () => {};
  @State actorX: number = 0.60;
  @State actorY: number = 0.70;
  @State walking: boolean = false;
  @State waving: boolean = false;
  @State walkPose: boolean = false;
  @State strolling: boolean = false;
  @State traveling: boolean = false;
  @State sceneWidth: number = 346;
  @State sceneHeight: number = 277;
  @State hint: string = '';
  private currentSpot: string = 'center';
  private currentDestination: string = 'earth';
  private pathTimer: number = -1;
  private poseTimer: number = -1;
  private patrolTimer: number = -1;
  private waveTimer: number = -1;
  private travelTimer: number = -1;
  private generation: number = 0;

  aboutToAppear(): void { this.syncLocation(); }
  aboutToDisappear(): void {
    this.generation++;
    clearTimeout(this.pathTimer); clearTimeout(this.waveTimer); clearTimeout(this.travelTimer);
    clearInterval(this.poseTimer); clearInterval(this.patrolTimer);
    this.strolling = false;
  }
  syncLocation(): void {
    if (!this.walking) {
      const spot = ExplorationEngine.spot(this.exploration.spot);
      this.actorX = spot.x; this.actorY = spot.y; this.currentSpot = spot.id;
    }
    this.currentDestination = this.exploration.destination;
  }
  sceneResource(): Resource {
    if (this.exploration.destination === 'moon') { return $r('app.media.cabin_explore_moon'); }
    if (this.exploration.destination === 'mars') { return $r('app.media.cabin_explore_mars'); }
    if (this.exploration.destination === 'saturn') { return $r('app.media.cabin_explore_saturn'); }
    return $r('app.media.cabin_explore_earth');
  }
  actor(): Resource {
    if (this.waving) { return $r('app.media.astronaut_wave'); }
    return this.walking && this.walkPose ? $r('app.media.astronaut_walk') : $r('app.media.astronaut_idle');
  }
  talk(): void {
    if (this.walking || this.traveling) { this.hint = '等我走到那里，再和你聊！'; return; }
    clearTimeout(this.waveTimer);
    this.waving = true; this.hint = ''; this.onTalk();
    this.waveTimer = setTimeout(() => { this.waving = false; }, 1600);
  }
  startWalk(id: string): void {
    if (this.walking || this.traveling) { return; }
    const route = ExplorationEngine.route(this.currentSpot, id);
    if (route.length === 0) { this.talk(); return; }
    this.walking = true; this.waving = false;
    this.hint = '小航正在走向' + ExplorationEngine.spot(id).name + '…';
    this.poseTimer = setInterval(() => { this.walkPose = !this.walkPose; }, 190);
    const token = ++this.generation;
    this.walkSegment(route, 0, id, token);
  }
  walkSegment(route: CabinSpot[], index: number, destination: string, token: number): void {
    if (token !== this.generation) { return; }
    if (index >= route.length) {
      clearInterval(this.poseTimer);
      this.walking = false; this.walkPose = false; this.hint = ''; this.currentSpot = destination;
      this.onMove(destination); return;
    }
    const next = route[index];
    const distance = Math.sqrt(Math.pow(next.x - this.actorX, 2) + Math.pow(next.y - this.actorY, 2));
    const duration = Math.max(350, Math.min(1100, Math.round(distance * 4200)));
    this.getUIContext().animateTo({ duration: duration, curve: Curve.Linear }, () => {
      this.actorX = next.x; this.actorY = next.y;
    });
    this.pathTimer = setTimeout(() => { this.walkSegment(route, index + 1, destination, token); }, duration);
  }
  floorTap(event: ClickEvent): void {
    if (this.walking || this.traveling) { return; }
    const x = event.x / this.sceneWidth;
    const y = event.y / this.sceneHeight;
    let nearest = ExplorationEngine.spot('center');
    let distance = 10;
    ExplorationEngine.spots().forEach((spot: CabinSpot) => {
      const d = Math.pow(x - spot.x, 2) + Math.pow(y - spot.y, 2);
      if (d < distance) { nearest = spot; distance = d; }
    });
    if (distance > 0.07) { this.hint = '点点舱内的发光圆点，或者在下面选个地方。'; return; }
    this.startWalk(nearest.id);
  }
  toggleStroll(): void {
    this.strolling = !this.strolling;
    clearInterval(this.patrolTimer);
    if (this.strolling) {
      this.hint = '我去小屋里逛逛，你可以随时叫住我。';
      this.patrolStep();
      this.patrolTimer = setInterval(() => { this.patrolStep(); }, 4500);
    } else { this.hint = '散步已暂停。等这一步走完，我就在这里陪你。'; }
  }
  patrolStep(): void {
    if (this.walking || this.traveling) { return; }
    const stops: string[] = ['center', 'garden', 'rest', 'console', 'window'];
    this.startWalk(stops[(stops.indexOf(this.currentSpot) + 1) % stops.length]);
  }
  travel(id: string): void {
    if (this.walking || this.traveling || id === this.exploration.destination) { return; }
    this.traveling = true;
    this.hint = '星光正在流转，我们去看看' + ExplorationEngine.destination(id).name + '。';
    this.travelTimer = setTimeout(() => {
      this.onTravel(id); this.traveling = false; this.hint = '';
    }, 900);
  }

  @Builder
  stage() {
    Stack({ alignContent: Alignment.TopStart }) {
      Image(this.sceneResource()).width('100%').height('100%').objectFit(ImageFit.Fill)
        .accessibilityText('可互动的太空舱，点击舱内位置让小航走过去')
        .onClick((event: ClickEvent) => { this.floorTap(event); })
      ForEach(ExplorationEngine.spots(), (spot: CabinSpot) => {
        Button({ type: ButtonType.Circle }) {
          Circle().width(7).height(7).fill(this.exploration.spot === spot.id ? '#F1BD91' : '#A4DFC8')
            .shadow({ radius: 9, color: '#88A4DFC8' })
        }.width(28).height(28).backgroundColor('#244D6D67').border({ width: 1, color: '#66A4DFC8' })
          .position({ x: this.sceneWidth * spot.x - 14, y: this.sceneHeight * spot.y - 14 })
          .accessibilityText('走到' + spot.name).onClick(() => { this.startWalk(spot.id); })
      }, (spot: CabinSpot) => spot.id)
      Image(this.actor()).width(this.sceneWidth * 0.13).height(this.sceneWidth * 0.13 * 4 / 3).objectFit(ImageFit.Fill)
        .position({ x: this.sceneWidth * (this.actorX - 0.065),
          y: this.sceneHeight * this.actorY - this.sceneWidth * 0.13 * 4 / 3 * 190 / 192 })
        .rotate({ angle: this.walking ? (this.walkPose ? -3 : 3) : 0, centerX: '50%', centerY: '100%' })
        .accessibilityText('宇航员小航，点击和他打招呼').onClick(() => { this.talk(); })
      Row({ space: 5 }) {
        Circle().width(4).height(4).fill(GREEN)
        Text(this.walking ? '小航散步中' : '点点小航 · 打个招呼').fontSize(9).fontColor(INK)
      }.padding({ left: 9, right: 9, top: 7, bottom: 7 }).backgroundColor('#CF0E202B')
        .borderRadius(20).position({ x: 12, y: 12 }).hitTestBehavior(HitTestMode.None)
      if (this.traveling) {
        Column({ space: 12 }) {
          Image($r('app.media.ic_orbit')).width(41).height(41).fillColor(GREEN)
          Text('下一站星光，即将抵达').fontSize(14).fontColor(INK)
        }.width('100%').height('100%').justifyContent(FlexAlign.Center).backgroundColor('#D916233C')
      }
    }.width('100%').aspectRatio(1.25).borderRadius(22).clip(true).border({ width: 1, color: '#334955' })
      .onAreaChange((_: Area, area: Area) => { this.sceneWidth = Number(area.width); this.sceneHeight = Number(area.height); })
  }
  @Builder
  spotButton(spot: CabinSpot) {
    Button(spot.name).fontSize(11).fontColor(this.exploration.spot === spot.id ? GREEN : DIM)
      .height(39).backgroundColor(this.exploration.spot === spot.id ? '#22403F' : '#142331')
      .borderRadius(11).border({ width: 1, color: this.exploration.spot === spot.id ? '#649E8A' : '#273846' })
      .onClick(() => { this.startWalk(spot.id); })
  }
  build() {
    Column({ space: 0 }) {
      Row() {
        Text('LITTLE STEPS, BIG UNIVERSE').fontSize(9).fontColor(GREEN).letterSpacing(1.6).layoutWeight(1)
        Text(this.exploration.visited.length + ' / 4 处风景').fontSize(10).fontColor(DIM)
      }.width('100%').margin({ bottom: 10 })
      Text('和小航，去看星星').fontSize(28).fontColor(INK).fontWeight(FontWeight.Bold).width('100%').margin({ bottom: 9 })
      Text('点点宇航员聊聊天，也可以让他走到你想去的地方。').fontSize(11).fontColor(DIM).lineHeight(20).width('100%').margin({ bottom: 20 })
      this.stage()
      Row({ space: 9 }) {
        Text('小航').fontSize(14).fontColor(INK).fontWeight(FontWeight.Medium)
        Text(this.walking ? '正在散步' : ExplorationEngine.spot(this.exploration.spot).name).fontSize(10).fontColor(DIM).layoutWeight(1)
        Button(this.strolling ? '停止漫步' : '自由漫步').fontSize(10).fontColor(this.strolling ? ORANGE : GREEN)
          .height(35).backgroundColor('#233B40').borderRadius(11).onClick(() => { this.toggleStroll(); })
        Button('打个招呼').fontSize(10).fontColor('#17352E').height(35).backgroundColor(GREEN).borderRadius(11)
          .onClick(() => { this.talk(); })
      }.width('100%').margin({ top: 14, bottom: 12 })
      Text(this.hint !== '' ? this.hint : this.exploration.message).fontSize(12).fontColor('#C8DCD1')
        .lineHeight(22).width('100%').padding(15).backgroundColor('#193036').borderRadius(16).margin({ bottom: 18 })
      GridRow({ columns: 3, gutter: 8 }) {
        ForEach(ExplorationEngine.spots(), (spot: CabinSpot) => {
          GridCol() { this.spotButton(spot) }
        }, (spot: CabinSpot) => spot.id)
      }.width('100%').margin({ bottom: 25 })
      Row() {
        Text('今天，想看哪片星空？').fontSize(18).fontColor(INK).fontWeight(FontWeight.Bold).layoutWeight(1)
        Text('点击切换').fontSize(10).fontColor(DIM)
      }.width('100%').margin({ bottom: 14 })
      GridRow({ columns: 2, gutter: 10 }) {
        ForEach(ExplorationEngine.destinations(), (destination: Destination) => {
          GridCol() {
            Column({ space: 8 }) {
              Row() {
                Circle().width(17).height(17).fill(destination.color)
                  .shadow({ radius: 10, color: '#44A4DFC8' })
                Blank()
                Text(this.exploration.destination === destination.id ? '当前观景' : this.exploration.visited.indexOf(destination.id) >= 0 ? '已点亮' : '待探索')
                  .fontSize(9).fontColor(this.exploration.destination === destination.id ? GREEN : DIM)
              }.width('100%')
              Text(destination.name).fontSize(17).fontColor(INK).fontWeight(FontWeight.Medium).width('100%')
              Text(destination.tagline).fontSize(9).fontColor(DIM).lineHeight(17).width('100%')
            }.padding(15).width('100%').backgroundColor(this.exploration.destination === destination.id ? '#213B40' : '#142331')
              .borderRadius(17).border({ width: 1, color: this.exploration.destination === destination.id ? '#639286' : '#273846' })
              .onClick(() => { this.travel(destination.id); })
          }
        }, (destination: Destination) => destination.id)
      }.width('100%').margin({ bottom: 18 })
      Row({ space: 10 }) {
        Image($r('app.media.ic_orbit')).width(22).height(22).fillColor(ORANGE)
        Column({ space: 7 }) {
          Text('来自' + ExplorationEngine.destination(this.exploration.destination).name + '的小知识').fontSize(12).fontColor(INK)
          Text(ExplorationEngine.destination(this.exploration.destination).fact).fontSize(11).fontColor(DIM).lineHeight(21)
        }.alignItems(HorizontalAlign.Start).layoutWeight(1)
      }.width('100%').padding(15).backgroundColor('#192833').borderRadius(16)
      Text('已陪小航完成 ' + this.exploration.steps + ' 次漫步 · 打过 ' + this.exploration.interactions + ' 次招呼')
        .fontSize(10).fontColor(DIM).margin({ top: 20, bottom: 12 })
      Text('星际观景为场景仿真，月球是地球的天然卫星。离开互动页面后，自由漫步会暂停。')
        .fontSize(9).fontColor('#738D9A').lineHeight(18).margin({ bottom: 18 })
    }.width('100%').alignItems(HorizontalAlign.Start)
  }
}
