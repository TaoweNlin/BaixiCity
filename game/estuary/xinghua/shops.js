import {design} from '../../shops/avenue/layout.js'
// Only addresses within the walking street and its corner returns opt in.
// N/S/E/W mark additional window faces. The surveyed door is always the primary one.
export const tenants=new Map([
 ['DY050',design('books','HARUMI',[0x123941,0xefbd69,0xefe1c8,0x815038],{show:'NS',doors:'N',walkIn:true,trim:'library',emblem:6,copy:'月下书展',sub:'BOOKS   &   GIFTS',blade:1,bay:2.51})],
 ['DY049',design('apparel','WAVE STITCH',[0x752d40,0xf1bb79,0xe4c8b8,0x303344],{show:'W',awning:'sail',trim:'balcony',copy:'海风衣橱',sub:'SELECT   /   ATELIER',blade:-1})],
 ['DY038',design('crepe','APRICOT',[0x9f3430,0xffb358,0xffebc8,0x664736],{show:'W',awning:'sail',copy:'蜜杏鲜奶',sub:'CRÊPE   STAND',blade:-1})],
 ['DY039',design('bakery','ORANGE OVEN',[0x175d55,0xffb33f,0xedc98c,0x8f472e],{show:'E',awning:'stripe',trim:'loft',copy:'刚刚出炉',sub:'BREAD   /   BUTTER',blade:1})],
 ['DY051',design('toy','TINY TIDE',[0x2f488c,0xff6a43,0xeedab4,0x233859],{show:'WE',trim:'pop',copy:'积木航线',sub:'PLAY   WORKS',blade:-1})],
 ['DY047',design('soda','CITRUS',[0xd85c20,0xffca49,0xffe1ad,0x105059],{show:'NS',awning:'stripe',drink:'冰橘汽水',copy:'冰橘特调',sub:'FRESH   SODA',blade:1})],
 ['DY046',design('craft','BRICKYARD',[0x953b26,0xffb950,0xc06745,0x293942],{show:'WE',trim:'loft',emblem:1,copy:'周末工坊',sub:'PRINT   /   MAKE',blade:-1})],
 ['DY048',design('theatre','BLUE ROOM',[0x203365,0x55ddd9,0xaab4bf,0x384255],{show:'N',trim:'stage',copy:'潮声剧场',sub:'LIVE   ON   STAGE',blade:1})],
 ['DY031',design('ice','MIDSUMMER',[0x167c79,0xff8761,0xe6dfbb,0x875949],{show:'SE',awning:'sail',drink:'冰橘汽水',copy:'小满冰沙',sub:'SHAVED   ICE',blade:-1})],
 ['DY033',design('records','HIGHBALL',[0x292735,0xf15142,0xba674b,0x333a47],{show:'EW',trim:'loft',copy:'黑胶之夜',sub:'VINYL   &   SODA',blade:1,emblem:4})],
 ['DY058',design('games','WHALE PORT',[0x203461,0x40e4f0,0xb0cbe1,0x253154],{show:'NSE',doors:'N',trim:'pop',copy:'深海挑战',sub:'GAME   CENTER',blade:1})],
 ['DY040',design('hotel','WINDWARD',[0x3c4744,0xf4c16d,0xe6d8bd,0x635446],{show:'E',trim:'balcony',copy:'云上客房',sub:'BOUTIQUE   HOTEL',blade:1})],
 ['DY041',design('screen','SUNSET',[0x671c2b,0xffbf55,0xd2c3b3,0x3f2b3b],{show:'SW',doors:'S',trim:'stage',copy:'海上放映',sub:'CINEMA   ·   3F',blade:-1})],
 ['DY055',design('photo','IRIS',[0x293f57,0xff8051,0xcacbc2,0x374451],{show:'W',emblem:3,copy:'胶卷冲洗',sub:'PHOTO   STUDIO',blade:1})],
 ['DY036',design('garden','MADDER',[0x255d50,0xffa58d,0xe4cbad,0x694c3a],{show:'S',awning:'sail',copy:'茜庭花事',sub:'FLOWER   STUDIO',blade:1})],
 ['DY037',design('pigments','COLOUR DOCK',[0x2d516f,0xff963c,0xa6b0b5,0x523b37],{show:'S',trim:'loft',copy:'海港色谱',sub:'PIGMENT   LAB',blade:1})],
 ['DY064',design('parcel','SWIFT',[0x186692,0xffb022,0xdedcd3,0x345064],{show:'N',copy:'今日达',sub:'LOCAL   MAIL',blade:1})]
])
