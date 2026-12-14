// 🪐 Planet clocks data. Source: NASA National Space Science Data Center, Planetary Fact Sheet (metric),
// https://nssdc.gsfc.nasa.gov/planetary/factsheet/
// solar = length of the solar day (noon to noon) in Earth hours, from "Length of Day".
// side  = sidereal rotation period in hours (negative = spins backwards, retrograde).
// year  = orbital period in Earth days (sidereal).
// Gas giants: the fact sheet gives the rotation of the magnetic field (System III), noted per planet.
window.UC_PLANETS = [
 {id:'mercury',name:'Mercury',emoji:'☿️',color:'#b9b3a8',solar:4222.6,side:1407.6,year:87.969,
  note:'A Mercury day is huge: the Sun takes about 176 Earth days to go from one noon to the next, which is exactly two Mercury years.'},
 {id:'venus',name:'Venus',emoji:'♀️',color:'#e8c98a',solar:2802.0,side:-5832.5,year:224.701,retro:true,
  note:'Venus spins backwards (retrograde), so the Sun rises in the west and its clock runs backwards. A Venus day is about 117 Earth days, longer than its year.'},
 {id:'earth',name:'Earth',emoji:'🌍',color:'#5aa9ff',solar:24.0,side:23.9345,year:365.256,
  note:'Our home. The Earth clock here shows Coordinated Universal Time.'},
 {id:'moon',name:'Moon',emoji:'🌙',color:'#d8d8d8',solar:708.7,side:655.7,year:27.322,yearLabel:'month around Earth',
  note:'Our Moon keeps the same face towards Earth, so one Moon day (sunrise to sunrise) is about 29.5 Earth days. Its "year" here is one lap around Earth.'},
 {id:'mars',name:'Mars',emoji:'♂️',color:'#e0704a',solar:24.6597,side:24.6229,year:686.980,
  note:'A Mars day is called a "sol" and is only about 40 minutes longer than an Earth day. Mars also has its own clock: Mars Coordinated Time.'},
 {id:'jupiter',name:'Jupiter',emoji:'♃',color:'#e0b080',solar:9.9259,side:9.9250,year:4332.589,
  note:'The fastest spinner: a day lasts under 10 hours. Being a gas giant with no solid surface, this is the spin of its magnetic field.'},
 {id:'saturn',name:'Saturn',emoji:'♄',color:'#e6d59a',solar:10.656,side:10.656,year:10759.22,
  note:'A day is about 10.7 hours. Being a gas giant, this is the spin of its magnetic field.'},
 {id:'uranus',name:'Uranus',emoji:'⛢',color:'#9fe3e3',solar:17.24,side:-17.24,year:30688.5,retro:true,
  note:'Uranus lies on its side and spins backwards (retrograde), so its clock runs backwards. Its year lasts about 84 Earth years.'},
 {id:'neptune',name:'Neptune',emoji:'♆',color:'#4f7cff',solar:16.11,side:16.11,year:60182,
  note:'A day is about 16 hours, and a year lasts about 165 Earth years.'},
 {id:'pluto',name:'Pluto',emoji:'♇',color:'#c9a58a',solar:153.2820,side:-153.2928,year:90560,retro:true,dwarf:true,
  note:'A dwarf planet, included for fun. Pluto spins backwards (retrograde), so its clock runs backwards. One Pluto day is about 6.4 Earth days.'}
];
