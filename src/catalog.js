// Каталог легко расширять: добавляй новые объекты и указывай requiredLevel.
export const CROPS = [
 {id:'wheat',name:'Пшеница',emoji:'🌾',seedPrice:4,growSeconds:25,yield:3,sellPrice:3,requiredLevel:1,category:'Зерновые'},
 {id:'corn',name:'Кукуруза',emoji:'🌽',seedPrice:6,growSeconds:35,yield:3,sellPrice:4,requiredLevel:1,category:'Зерновые'},
 {id:'cotton',name:'Хлопок',emoji:'☁️',seedPrice:9,growSeconds:50,yield:3,sellPrice:7,requiredLevel:2,category:'Технические'},
 {id:'strawberry',name:'Клубника',emoji:'🍓',seedPrice:12,growSeconds:60,yield:4,sellPrice:8,requiredLevel:2,category:'Ягоды'},
 {id:'carrot',name:'Морковь',emoji:'🥕',seedPrice:7,growSeconds:40,yield:3,sellPrice:5,requiredLevel:3,category:'Овощи'},
 {id:'potato',name:'Картофель',emoji:'🥔',seedPrice:10,growSeconds:55,yield:4,sellPrice:6,requiredLevel:4,category:'Овощи'},
 {id:'sunflower',name:'Подсолнечник',emoji:'🌻',seedPrice:16,growSeconds:75,yield:4,sellPrice:10,requiredLevel:5,category:'Технические'},
 {id:'tomato',name:'Помидоры',emoji:'🍅',seedPrice:20,growSeconds:90,yield:5,sellPrice:11,requiredLevel:6,category:'Овощи'}
];
export const ANIMALS = [
 {id:'chicken',name:'Курица',emoji:'🐔',price:35,requiredLevel:1,product:'Яйца'},
 {id:'cow',name:'Корова',emoji:'🐄',price:120,requiredLevel:1,product:'Молоко'},
 {id:'sheep',name:'Овца',emoji:'🐑',price:95,requiredLevel:1,product:'Шерсть'},
 {id:'goat',name:'Коза',emoji:'🐐',price:85,requiredLevel:1,product:'Козье молоко'},
 {id:'duck',name:'Утка',emoji:'🦆',price:140,requiredLevel:3,product:'Утиные яйца'},
 {id:'pig',name:'Свинья',emoji:'🐖',price:220,requiredLevel:5,product:'Деликатесная продукция'},
 {id:'rabbit',name:'Кролик',emoji:'🐇',price:180,requiredLevel:6,product:'Пух'}
];
export const animalLimit = (animalId, level) => {
 const base = {chicken:2,cow:1,sheep:1,goat:1};
 if (!(animalId in base)) return Math.max(0, level - 2);
 return base[animalId] + Math.max(0, level - 1);
};
export const plotsForLevel = level => Math.min(24, 6 + (level - 1) * 2);
export const xpForNextLevel = level => 100 + (level - 1) * 75;
