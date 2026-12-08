// Exploration data is independent of rendering, so ArkUI and the browser share the same interactions.
export class Destination {
    constructor(id, name, tagline, fact, color) {
        this.id = id;
        this.name = name;
        this.tagline = tagline;
        this.fact = fact;
        this.color = color;
    }
}
export class CabinSpot {
    constructor(id, name, x, y) {
        this.id = id;
        this.name = name;
        this.x = x;
        this.y = y;
    }
}
export class ExplorationState {
    constructor() {
        this.destination = 'earth';
        this.spot = 'center';
        this.visited = ['earth'];
        this.interactions = 0;
        this.steps = 0;
        this.message = '嗨，我是小航。点点我，或者选个位置，我们一起逛逛小屋吧！';
    }
}
export class ExplorationEngine {
    static destinations() {
        return [
            new Destination('earth', '地球', '把蓝色故乡装进舷窗', '地球是目前已知唯一拥有生命的行星，表面约 71% 被海洋覆盖。', '#8AD5CB'),
            new Destination('moon', '月球', '去看看安静的银色月海', '月球是地球的天然卫星。月海是古老的玄武岩平原，并不是真正的海。', '#CBD0E5'),
            new Destination('mars', '火星', '向红色地平线说声你好', '火星表面的铁氧化物让它呈现红色。它的奥林帕斯山是太阳系最高的火山之一。', '#E9AE8A'),
            new Destination('saturn', '土星', '与环绕星球的冰晶相遇', '土星的光环主要由冰粒与岩石碎片组成，明亮的环带并不是一整块圆盘。', '#E8D09D')
        ];
    }
    // Coordinates represent astronaut feet in the 1200 × 960 scene, rather than sprite top-left.
    static spots() {
        return [
            new CabinSpot('center', '舱内漫步', 0.60, 0.70),
            new CabinSpot('window', '舷窗看星', 0.72, 0.64),
            new CabinSpot('garden', '看看植物', 0.56, 0.74),
            new CabinSpot('rest', '休息一下', 0.40, 0.65),
            new CabinSpot('console', '工作台', 0.70, 0.70)
        ];
    }
    static destination(id) {
        const list = ExplorationEngine.destinations();
        return list.find((item) => item.id === id) || list[0];
    }
    static spot(id) {
        const list = ExplorationEngine.spots();
        return list.find((item) => item.id === id) || list[0];
    }
    static fresh() { return new ExplorationState(); }
    static count(value) {
        return Number.isFinite(value) ? Math.max(0, Math.min(1000000, Math.floor(value))) : 0;
    }
    static restore(source) {
        const state = ExplorationEngine.fresh();
        if (!source || typeof source !== 'object') {
            return state;
        }
        state.destination = ExplorationEngine.destination(source.destination).id;
        state.spot = ExplorationEngine.spot(source.spot).id;
        state.interactions = ExplorationEngine.count(source.interactions);
        state.steps = ExplorationEngine.count(source.steps);
        state.visited = ['earth'];
        if (Array.isArray(source.visited)) {
            source.visited.slice(0, 100).forEach((id) => {
                if (typeof id === 'string' && ExplorationEngine.destination(id).id === id && state.visited.indexOf(id) < 0) {
                    state.visited.push(id);
                }
            });
        }
        if (state.visited.indexOf(state.destination) < 0) {
            state.visited.push(state.destination);
        }
        if (typeof source.message === 'string' && source.message.trim().length > 0) {
            state.message = source.message.slice(0, 160);
        }
        return state;
    }
    static route(from, to) {
        const start = ExplorationEngine.spot(from);
        const end = ExplorationEngine.spot(to);
        if (start.id !== from || end.id !== to || start.id === end.id) {
            return [];
        }
        const route = [];
        // Aisle routing keeps the long left/right crossing below the table and bed edge.
        if (start.id === 'rest' || end.id === 'rest') {
            route.push(new CabinSpot('aisle', '舱内过道', 0.52, 0.70));
            if (end.id !== 'rest' && end.id !== 'garden' && end.id !== 'center') {
                route.push(ExplorationEngine.spot('center'));
            }
        }
        else if (start.id !== 'center' && end.id !== 'center' &&
            start.id !== 'console' && end.id !== 'console') {
            route.push(ExplorationEngine.spot('center'));
        }
        route.push(end);
        return route;
    }
    static move(state, spotId) {
        const spot = ExplorationEngine.spot(spotId);
        if (spot.id !== spotId) {
            return '这个位置还不能到达，换个舱内位置试试吧。';
        }
        if (state.spot !== spotId) {
            state.steps = ExplorationEngine.count(state.steps + 1);
        }
        state.spot = spotId;
        if (spotId === 'window') {
            state.message = '到舷窗啦！今天的' + ExplorationEngine.destination(state.destination).name + '真漂亮。点点我，一起听个星际小知识吧。';
        }
        else if (spotId === 'garden') {
            state.message = '这片小绿叶也在认真长大呢。记得打开植物养护，让空气保持舒适！';
        }
        else if (spotId === 'rest') {
            state.message = '走累了就在这里歇一歇。关掉刺眼的灯，给自己留一点安静的时间。';
        }
        else if (spotId === 'console') {
            state.message = '工作台到达！氧气、温度、电量都值得留意，自动规则也会帮我们一起照看小屋。';
        }
        else {
            state.message = '小航正在舱里慢慢散步。宇宙再大，也别忘记活动一下身体！';
        }
        return state.message;
    }
    static talk(state) {
        const destination = ExplorationEngine.destination(state.destination);
        const turn = ExplorationEngine.count(state.interactions) % 3;
        state.interactions = ExplorationEngine.count(state.interactions + 1);
        if (turn === 0) {
            state.message = '收到你的招呼啦！我是小航，今天也很高兴和你一起住在星际小屋。';
        }
        else if (turn === 1) {
            if (state.spot === 'garden') {
                state.message = '植物养护会影响舱内湿度。去环境实验室调一调，看看小屋会怎样响应吧！';
            }
            else if (state.spot === 'rest') {
                state.message = '晚安模式会关闭氛围灯。点一下「晚安星河」，我们就能安静看星星啦。';
            }
            else if (state.spot === 'console') {
                state.message = '如果氧气太低，呼吸守护规则会自动开启供氧。可以用缺氧演练检查它哦！';
            }
            else {
                state.message = destination.fact;
            }
        }
        else {
            state.message = state.spot === 'window' ? destination.tagline + '。换个目的地，我们还能看见不一样的风景！' :
                '想去哪里就点一点舱内位置。我可以去舷窗、植物旁、休息区和工作台等你。';
        }
        return state.message;
    }
    static travel(state, destinationId) {
        const destination = ExplorationEngine.destination(destinationId);
        if (destination.id !== destinationId) {
            return '这个目的地还未开放，先选一颗已知星球吧。';
        }
        state.destination = destinationId;
        if (state.visited.indexOf(destinationId) < 0) {
            state.visited.push(destinationId);
        }
        state.message = '观景航线已切换到' + destination.name + '。' + destination.tagline + '，去舷窗和我一起看看吧！';
        return state.message;
    }
}
