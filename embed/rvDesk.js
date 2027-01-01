/* rvDesk.js — the Windows 13 desktop for the RUDVENTUR hub.

   Drop-in (after rvView.js):
     <script src="embed/rvDesk.js" defer></script>

   Puts the Windows 13 layout straight onto the page (no ENTER screen):
     top-left      RUDVENTUR notch menu (maps, weather and tool links with icons, view modes, Ko-fi)
     top-right     the R circle + useRbox (embed/useRbox.js; not built here)
     bottom-left   ⌨️ Keyboards, 💬 Global Chat
     bottom-right  🍿 PB1 opens the Popcorn Hub (PB2 + pix describer inside);
                   PB2 in the hub opens the bunker (embed/popcornWindow.js)
     bottom-middle taskbar: 🎃 start button, one button per open window, clock

   Services open in floating windows (drag the title bar, resize from the
   corner, ⛶ = full screen, _ = minimise to the taskbar, ↗ = real tab, ✕).
   On phones windows open full size. Sites that refuse to be shown inside
   another page (Ko-fi, Zoom Earth) open as a real tab instead.

   Popcorn window full screen choices (also in the notch menu's VIEW group and
   the home page logo menu): rvDesk.popcorn('max' | 'fullscreen' | 'camera' |
   'normal'). On wide, short screens (panoramic) the popcorn window opens
   filling the height. The Popcorn Hub inside asks for 'max' / 'normal' itself
   with a message { type: 'rudventur-popcorn-view', mode } (same site only).
*/
(function () {
  'use strict';
  if (window.rvDesk) return;

  var scriptEl = document.currentScript;
  // services are listed relative to the hub root (the folder above embed/)
  var HUB = scriptEl ? new URL('..', scriptEl.src).href : new URL('./', location.href).href;
  function url(u) { return new URL(u, HUB).href; }

  var APPS = {
    // the keyboard and chat buttons open the one translator, at the keyboard or at the Chat tab
    keyboard:   { icon: '⌨️', title: 'World Keyboards (in the translator)', via: 'translator', msg: { tab: 'translate', keyboard: true }, query: 'keyboard=1' },
    chat:       { icon: '💬', title: 'Global Chat (in the translator)', via: 'translator', msg: { tab: 'chat' }, query: 'tab=chat' },
    popcorn:    { icon: '🍿', title: 'Popcorn Hub', src: 'bottom-right-popcorn-complete.html?v=20261018-3', w: 600, h: 760, fit: true },
    mapmerger:  { icon: '🗺️', title: 'Map Merger Venti', src: 'https://rudventur.github.io/map-merger-venti/', w: 1000, h: 680 },
    translator: { icon: '🌐', title: 'Translator, chat and keyboards', src: 'https://rudventur.github.io/map-merger-venti/translator_v7.html', w: 1000, h: 680 },
    snout:      { icon: '🐾', title: 'Snout First', src: 'https://rudventur.github.io/map-merger-venti/snout-first.html', w: 900, h: 680 },
    weather:    { icon: '🌦️', title: 'Weather News', src: 'yesterday-today-tomorrow-weather.html', w: 720, h: 640 },
    ventusky:   { icon: '🌬️', title: 'Ventusky', src: 'https://www.ventusky.com/', w: 1000, h: 680 },
    windy:      { icon: '💨', title: 'Windy', src: 'https://embed.windy.com/embed.html?type=map&zoom=4&overlay=wind', w: 1000, h: 680 },
    blitz:      { icon: '⚡', title: 'Blitzortung', src: 'https://map.blitzortung.org/', w: 1000, h: 680 },
    nullschool: { icon: '🌍', title: 'Nullschool Earth', src: 'https://earth.nullschool.net/', w: 1000, h: 680 },
    zoomearth:  { icon: '🛰️', title: 'Zoom Earth', src: 'https://zoom.earth/', tab: true },
    social:     { icon: '🎸', title: 'RudVentur Social', src: 'https://rudventur.github.io/punk-script/', w: 760, h: 680 },
    bank:       { icon: '💰', title: 'Bank / Ledger', src: 'https://rudventur.github.io/bank/', w: 900, h: 700 },
    vault:      { icon: '🍿', title: 'FAKE popCornCoin Wallet', src: 'popcoin/', w: 560, h: 760 },
    win13:      { icon: '🪟', title: 'WINDOWS 13', src: 'https://rudventur.github.io/windows13/WINDOWS13-MASTER.html', tab: true },
    luxwin:     { icon: '🐧', title: 'LuxWin13', src: 'https://rudventur.github.io/LuxWin13/', tab: true },
    chemmulti:  { icon: '⚗️', title: 'ChemVentur Multi v118', src: 'https://rudventur.github.io/ChemVentur-Multi-v118/', w: 1100, h: 720 },
    chem:       { icon: '🧬', title: 'ChemVentur (classic)', src: 'ChemVentur/index.html', w: 1100, h: 720 },
    typegame:   { icon: '⌨️', title: 'Type Game', src: 'https://rudventur.github.io/punk-script/type-game.html', w: 1000, h: 700 },
    kofi:       { icon: '☕', title: 'Ko-fi', src: 'https://ko-fi.com/rudventur', tab: true },
    // Big Bike Shops: the directory and map page, then each shop opens in a new tab
    bikeshops:  { icon: '🚲', title: 'Big Bike Shops — Directory and Map', src: 'bike-shops.html', w: 1100, h: 720 },
    bikemap:    { icon: '🗺️', title: 'Bike Shop Map (OpenStreetMap)', src: 'bike-shops.html#map', w: 1100, h: 720 },
    compton:    { icon: '🚲', title: 'Compton Cycles', src: 'https://comptoncycles.co.uk/', tab: true },
    evans:      { icon: '🚴', title: 'Evans Cycles', src: 'https://www.evanscycles.com/', tab: true },
    halfords:   { icon: '🔧', title: 'Halfords', src: 'https://www.halfords.com/', tab: true },
    tredz:      { icon: '🚵', title: 'Tredz', src: 'https://www.tredz.co.uk/', tab: true },
    leisure:    { icon: '🏞️', title: 'Leisure Lakes Bikes', src: 'https://www.leisurelakesbikes.com/', tab: true },
    sigma:      { icon: '🏁', title: 'Sigma Sports', src: 'https://www.sigmasports.com/', tab: true },
    rutland:    { icon: '🚲', title: 'Rutland Cycling', src: 'https://www.rutlandcycling.com/', tab: true },
    rose:       { icon: '🌹', title: 'Rose Bikes', src: 'https://www.rosebikes.com/', tab: true },
    // Bike Builder: checklist, build guides, parts suppliers and frame builders
    bikebuilder:{ icon: '🔧', title: 'Bike Builder — Checklist and Guides', src: 'bike-builder.html', w: 1100, h: 720 },
    parktool:   { icon: '🔧', title: 'Park Tool Repair Help', src: 'https://www.parktool.com/en-us/blog/repair-help', tab: true },
    sheldon:    { icon: '📚', title: 'Sheldon Brown', src: 'https://www.sheldonbrown.com/', tab: true },
    shimano:    { icon: '⚙️', title: 'Shimano Dealer Manuals', src: 'https://si.shimano.com/', tab: true },
    // ArtSpace City's bike mode (the bike on the real map) and the pages that had no door yet
    artbike:    { icon: '🚲', title: 'ArtSpace City — Bike mode', src: 'https://rudventur.github.io/map-merger-venti/?mode=bike', w: 1000, h: 680 },
    unitcmp:    { icon: '⚖️', title: 'Unit Comparison', src: 'unit-comparison.html', w: 900, h: 680 },
    alphabets:  { icon: '🔤', title: 'World Alphabets', src: 'world-alphabets.html', w: 900, h: 680 },
    golden:     { icon: '🕹️', title: 'Golden Five — the cartridge shelf', src: 'golden-five.html', w: 900, h: 680 },
    camerabg:   { icon: '📷', title: 'Camera background', src: 'camera-background.html', w: 800, h: 640 },
    universe:   { icon: '🌌', title: 'RudVentur Universe', src: 'punk-script/universe.html', w: 1000, h: 700 },
    wifi:       { icon: '📶', title: 'WiFi Room Mapper', src: 'punk-script/wifi-mapper-v2-cam.html', w: 1000, h: 700 },
    unitarch:   { icon: '📐', title: 'Unit Architect', src: 'punk-script/unit_architect.html', w: 900, h: 680 },
    rrdict:     { icon: '📖', title: 'RR Dictionary', src: 'rr-dictionary/rr-dictionary.html', w: 900, h: 680 },
    owe1:       { icon: '🧾', title: 'Peoples Bank — Ownings Only', src: 'owe2owe1.html', w: 800, h: 680 },
    player:     { icon: '🎬', title: 'RudVentur Player — double-language subtitles', src: 'media-player/index.html', w: 900, h: 700 },
    links:      { icon: '🔗', title: 'Links by country', src: 'links.html', w: 900, h: 700 },
    owe2:       { icon: '🤝', title: 'Lending System — The File You Own', src: 'owe2owe2.html', w: 800, h: 680 }
  };
  // The notch menu (top-left). To add a link: add it to APPS above (icon, title, src),
  // then put its id in one of these groups, or add a new group: ['<icon> <NAME>', [ids]].
  var MENU = [
    ['🗺️ MAPS', ['mapmerger', 'ventusky', 'windy', 'blitz', 'nullschool', 'zoomearth']],
    ['🚲 BIG BIKE SHOPS', ['bikeshops', 'bikemap', 'compton', 'evans', 'halfords', 'tredz', 'leisure', 'sigma', 'rutland', 'rose']],
    ['🔧 BIKE BUILDER', ['bikebuilder', 'parktool', 'sheldon', 'shimano']],
    ['🛠️ TOOLS', ['translator', 'snout', 'weather', 'keyboard']],
    ['🎸 SOCIAL', ['social', 'chat']],
    ['💰 BANK', ['bank', 'vault']],
    ['🪟 OS', ['win13', 'luxwin']],
    ['☢️ CHEMVENTUR', ['chemmulti', 'chem', 'typegame']]
  ];

  // Icon-only service menus (top-left menu). Each set: ['<icon> <NAME>', [[flag-or-emoji, [items]], ...]].
  // An item is [name, domain] (opens https://<domain>/ in a real tab), [name, domain, fullUrl],
  // or an APPS id string (opens that app, in a window where it has one). The picture is the site's
  // own favicon; if it can't load, the first letter is shown. No words, so nothing needs translating
  // (the name is only the hover/screen-reader label).
  // the groups that live under the single 🌐 FREE & PUBLIC row of the menu (they all still work with mountIcons)
  var FREE_PUBLIC = ['search', 'transport', 'public', 'help', 'learn', 'toolsai', 'software', 'network'];
  var ICONSETS = [
    ['🏦 BANKS', [
      ['🇬🇧', [['Barclays','barclays.co.uk'],['HSBC','hsbc.co.uk'],['Lloyds','lloydsbank.com'],['NatWest','natwest.com'],
        ['Santander UK','santander.co.uk'],['Nationwide','nationwide.co.uk'],['Halifax','halifax.co.uk'],['TSB','tsb.co.uk'],
        ['First Direct','firstdirect.com'],['Virgin Money','virginmoney.com'],['Monzo','monzo.com'],['Starling','starlingbank.com']]],
      ['🇵🇱', [['PKO BP','pkobp.pl'],['Pekao','pekao.com.pl'],['mBank','mbank.pl'],['ING Bank Śląski','ing.pl'],
        ['Santander Bank Polska','santander.pl'],['Millennium','bankmillennium.pl'],['Alior','aliorbank.pl'],['BNP Paribas PL','bnpparibas.pl'],
        ['Credit Agricole PL','credit-agricole.pl'],['VeloBank','velobank.pl']]],
      ['🌍', [['Revolut','revolut.com'],['Wise','wise.com'],['PayPal','paypal.com'],['N26','n26.com'],['ING','ing.com'],
        ['BNP Paribas','group.bnpparibas'],['Deutsche Bank','deutsche-bank.de'],['Santander','santander.com'],['UBS','ubs.com'],
        ['Citi','citi.com'],['Chase','chase.com'],['Bank of America','bankofamerica.com'],['Wells Fargo','wellsfargo.com'],['Western Union','westernunion.com']]]
    ], 'banks'],
    ['🌦️ WEATHER MAPS', [
      ['🗺️', ['ventusky','windy','nullschool','zoomearth','blitz',
        ['Met Office','metoffice.gov.uk','https://www.metoffice.gov.uk/weather/maps-and-charts/rainfall-radar-forecast-map'],
        ['RainViewer','rainviewer.com'],['Meteoblue','meteoblue.com'],['Windfinder','windfinder.com'],['SAT24','sat24.com']]],
      ['🌤️', [['BBC Weather','bbc.co.uk','https://www.bbc.co.uk/weather'],['Yr','yr.no'],['AccuWeather','accuweather.com'],
        ['Weather.com','weather.com'],['Weather Underground','wunderground.com'],['IMGW Poland','meteo.imgw.pl'],
        ['DWD Germany','dwd.de'],['NOAA','weather.gov'],['Kachelmann','kachelmannwetter.com']]]
    ], 'weather'],
    ['📣 SOCIAL MEDIA', [
      ['💬', [['WhatsApp','whatsapp.com'],['Messenger','messenger.com'],['Telegram','telegram.org'],['Signal','signal.org'],
        ['Discord','discord.com'],['Snapchat','snapchat.com']]],
      ['📸', [['Facebook','facebook.com'],['Instagram','instagram.com'],['X','x.com'],['TikTok','tiktok.com'],['YouTube','youtube.com'],
        ['LinkedIn','linkedin.com'],['Reddit','reddit.com'],['Pinterest','pinterest.com'],['Threads','threads.net'],['Bluesky','bsky.app'],
        ['Mastodon','joinmastodon.org'],['Twitch','twitch.tv'],['Tumblr','tumblr.com']]]
    ], 'social'],
    ['🚲 BIKES', [
      ['🗺️', ['bikemap','artbike','bikeshops','bikebuilder']],
      ['🏬', [['Compton Cycles','comptoncycles.co.uk'],['Evans Cycles','evanscycles.com'],['Halfords','halfords.com'],['Tredz','tredz.co.uk'],
        ['Leisure Lakes Bikes','leisurelakesbikes.com'],['Sigma Sports','sigmasports.com'],['Rutland Cycling','rutlandcycling.com'],['Rose Bikes','rosebikes.com']]],
      ['🔧', [['Park Tool','parktool.com','https://www.parktool.com/en-us/blog/repair-help'],['Sheldon Brown','sheldonbrown.com'],['Shimano','shimano.com','https://si.shimano.com/']]]
    ], 'bikes'],
    // ── free and public services (added 2026-12-14): all free to use, no account needed to look ──
    ['🔎 SEARCH & ANSWERS', [
      ['🔍', [['Google','google.com'],['Bing','bing.com'],['DuckDuckGo','duckduckgo.com'],['Brave Search','search.brave.com'],
        ['Startpage','startpage.com'],['Ecosia','ecosia.org'],['Qwant','qwant.com']]],
      ['📖', [['Wikipedia','wikipedia.org'],['Wiktionary','wiktionary.org'],['Wikimedia Commons','commons.wikimedia.org'],
        ['Internet Archive','archive.org'],['Wayback Machine','web.archive.org'],['Wolfram Alpha','wolframalpha.com'],
        ['Project Gutenberg','gutenberg.org'],['Google Scholar','scholar.google.com']]]
    ], 'search'],
    ['🚆 MAPS & TRANSPORT', [
      ['🇬🇧', [['Transport for London','tfl.gov.uk'],['National Rail','nationalrail.co.uk'],['Trainline','thetrainline.com'],
        ['Citymapper','citymapper.com'],['Traveline (buses)','traveline.info']]],
      ['🇵🇱', [['PKP Intercity','intercity.pl'],['Jakdojade','jakdojade.pl'],['ZTM Warszawa','ztm.waw.pl'],['PolRegio','polregio.pl']]],
      ['🇪🇺', [['Eurostar','eurostar.com'],['Interrail','interrail.eu'],['Eurail','eurail.com'],['FlixBus','flixbus.com'],['Omio','omio.com'],
        ['The Man in Seat 61','seat61.com']]],
      ['🇩🇪', [['Deutsche Bahn','bahn.de'],['BVG Berlin','bvg.de']]],
      ['🇫🇷', [['SNCF Connect','sncf-connect.com'],['RATP Paris','ratp.fr']]],
      ['🇪🇸', [['Renfe','renfe.com'],['Metro de Madrid','metromadrid.es'],['TMB Barcelona','tmb.cat']]],
      ['🇮🇹', [['Trenitalia','trenitalia.com'],['Italo','italotreno.it'],['ATM Milano','atm.it'],['ATAC Roma','atac.roma.it']]],
      ['🇳🇱', [['NS','ns.nl'],['9292','9292.nl'],['GVB Amsterdam','gvb.nl']]],
      ['🇮🇪', [['Irish Rail','irishrail.ie'],['Bus Éireann','buseireann.ie'],['Luas','luas.ie', 'https://www.luas.ie/'],['Transport for Ireland','transportforireland.ie']]],
      ['🇸🇪', [['SJ','sj.se'],['SL Stockholm','sl.se']]],
      ['🇵🇹', [['CP Comboios','cp.pt'],['Metro Lisboa','metrolisboa.pt'],['Carris','carris.pt']]],
      ['🇧🇪', [['SNCB','belgiantrain.be'],['STIB-MIVB','stib-mivb.be'],['De Lijn','delijn.be']]],
      ['🇨🇭', [['SBB','sbb.ch'],['ZVV Zürich','zvv.ch']]],
      ['🌍', [['OpenStreetMap','openstreetmap.org'],['Google Maps','maps.google.com'],['Waze','waze.com'],['Moovit','moovitapp.com'],
        ['Rome2Rio','rome2rio.com'],['Flightradar24','flightradar24.com'],['MarineTraffic','marinetraffic.com'],
        ['OpenRailwayMap','openrailwaymap.org']]]
    ], 'transport'],
    ['🏛️ PUBLIC SERVICES', [
      ['🇬🇧', [['GOV.UK','gov.uk'],['NHS','nhs.uk'],['MoneyHelper','moneyhelper.org.uk'],
        ['Royal Mail','royalmail.com'],['UK Parliament','parliament.uk'],['Office for National Statistics','ons.gov.uk'],
        ['The National Archives','nationalarchives.gov.uk'],['British Library','bl.uk'],['BBC','bbc.co.uk']]],
      ['🇵🇱', [['gov.pl','gov.pl'],['mObywatel','mobywatel.gov.pl'],['ZUS','zus.pl'],['Poczta Polska','poczta-polska.pl'],
        ['Wikipedia PL','pl.wikipedia.org']]],
      ['🇩🇪', [['Bund.de','bund.de'],['Gesund.bund.de (health)','gesund.bund.de'],['Deutsche Post','deutschepost.de'],['Destatis','destatis.de']]],
      ['🇫🇷', [['Service-Public','service-public.fr'],['Ameli (health)','ameli.fr'],['La Poste','laposte.fr'],['Impots.gouv','impots.gouv.fr'],['INSEE','insee.fr']]],
      ['🇪🇸', [['Administración (gob.es)','administracion.gob.es'],['Agencia Tributaria','agenciatributaria.es'],['Seguridad Social','seg-social.es', 'https://www.seg-social.es/'],['Sanidad','sanidad.gob.es'],['Correos','correos.es']]],
      ['🇮🇹', [['Italia.it','italia.it'],['INPS','inps.it'],['Agenzia delle Entrate','agenziaentrate.gov.it'],['Ministero della Salute','salute.gov.it'],['Poste Italiane','poste.it']]],
      ['🇳🇱', [['Overheid.nl','overheid.nl'],['Rijksoverheid','rijksoverheid.nl'],['Belastingdienst','belastingdienst.nl'],['PostNL','postnl.nl']]],
      ['🇮🇪', [['gov.ie','gov.ie'],['HSE (health)','hse.ie'],['Citizens Information','citizensinformation.ie'],['Revenue','revenue.ie'],['An Post','anpost.com']]],
      ['🇸🇪', [['Sverige.se','sverige.se'],['1177 (health)','1177.se'],['Skatteverket','skatteverket.se'],['Försäkringskassan','forsakringskassan.se'],['PostNord','postnord.se']]],
      ['🇵🇹', [['Portugal.gov.pt','portugal.gov.pt'],['ePortugal','eportugal.gov.pt'],['SNS (health)','sns.gov.pt'],['CTT','ctt.pt']]],
      ['🇧🇪', [['Belgium.be','belgium.be'],['Social Security','socialsecurity.be'],['bpost','bpost.be']]],
      ['🇨🇭', [['ch.ch','ch.ch'],['admin.ch','admin.ch'],['Swiss Post','post.ch']]],
      ['🇪🇺', [['Europa (EU)','europa.eu'],['Eurostat','ec.europa.eu','https://ec.europa.eu/eurostat']]],
      ['🌍', [['United Nations','un.org'],['World Health Organization','who.int'],['Red Cross','icrc.org'],['UNHCR','unhcr.org']]]
    ], 'public'],
    ['🆘 FREE HELP', [
      ['🇬🇧', [['Citizens Advice','citizensadvice.org.uk'],['Shelter','shelter.org.uk'],['StepChange (free debt advice)','stepchange.org'],
        ['National Debtline','nationaldebtline.org'],['Age UK','ageuk.org.uk'],['Mind','mind.org.uk'],['Samaritans','samaritans.org']]]
    ], 'help'],
    ['🎓 LEARN FREE', [
      ['📚', [['Khan Academy','khanacademy.org'],['MIT OpenCourseWare','ocw.mit.edu'],['edX','edx.org'],['Coursera','coursera.org'],
        ['Duolingo','duolingo.com'],['TED','ted.com'],['OpenLearn (Open University)','open.edu','https://www.open.edu/openlearn/']]],
      ['💻', [['freeCodeCamp','freecodecamp.org'],['MDN Web Docs','developer.mozilla.org'],['W3Schools','w3schools.com'],
        ['Can I use','caniuse.com'],['DevDocs','devdocs.io'],['Stack Overflow','stackoverflow.com']]],
      ['🇬🇧', [['Oak National Academy','thenational.academy']]]
    ], 'learn'],
    ['🧠 TOOLS & AI', [
      ['🤖', [['Claude','claude.ai'],['ChatGPT','chatgpt.com'],['Gemini','gemini.google.com'],['Copilot','copilot.microsoft.com'],
        ['Perplexity','perplexity.ai'],['Mistral Le Chat','chat.mistral.ai']]],
      ['🌐', [['DeepL','deepl.com'],['Google Translate','translate.google.com']]],
      ['🛠️', [['Canva','canva.com'],['Photopea','photopea.com'],['Remove.bg','remove.bg'],['TinyPNG','tinypng.com'],['Squoosh','squoosh.app'],
        ['iLovePDF','ilovepdf.com'],['CloudConvert','cloudconvert.com'],['Excalidraw','excalidraw.com'],['diagrams.net','app.diagrams.net'],
        ['CyberChef','gchq.github.io','https://gchq.github.io/CyberChef/'],['regex101','regex101.com']]]
    ], 'toolsai'],
    ['💾 FREE SOFTWARE', [
      ['🎞️', [['VLC','videolan.org'],['OBS Studio','obsproject.com'],['Audacity','audacityteam.org'],['HandBrake','handbrake.fr'],
        ['Blender','blender.org'],['GIMP','gimp.org'],['Krita','krita.org'],['Inkscape','inkscape.org']]],
      ['🗂️', [['Firefox','mozilla.org','https://www.mozilla.org/firefox/'],['Thunderbird','thunderbird.net'],['LibreOffice','libreoffice.org'],
        ['7-Zip','7-zip.org'],['KeePassXC','keepassxc.org'],['Notepad++','notepad-plus-plus.org']]],
      ['⌨️', [['VS Code','code.visualstudio.com'],['Git','git-scm.com'],['GitHub','github.com'],['Node.js','nodejs.org'],['Python','python.org'],
        ['Firebase','firebase.google.com']]],
      ['📦', [['Ninite','ninite.com'],['F-Droid','f-droid.org'],['Flathub','flathub.org'],['Microsoft Store','apps.microsoft.com'],['Google Play','play.google.com']]]
    ], 'software'],
    ['📡 NETWORK & WIFI', [
      ['⚡', [['Speedtest','speedtest.net'],['Fast.com','fast.com'],['Cloudflare Speed Test','speed.cloudflare.com'],
        ['Ofcom broadband and mobile checker','checker.ofcom.org.uk'],['Downdetector','downdetector.co.uk'],['Cloudflare Radar','radar.cloudflare.com']]],
      ['🗺️', [['WiGLE (WiFi map)','wigle.net'],['OpenCelliD','opencellid.org'],['ipinfo','ipinfo.io']]],
      ['🛡️', [['Have I Been Pwned','haveibeenpwned.com'],['VirusTotal','virustotal.com']]]
    ], 'network'],
    ['🧩 WEBSITES', [
      ['🌍', ['alphabets','unitcmp','unitarch','rrdict','universe']],
      ['🛠️', ['wifi','camerabg','golden']],
      ['💰', ['owe1','owe2']],
      ['🎬', ['player']]
    ], 'websites']
  ];


  // ── 💚 MENTAL HEALTH (added 2026-12-25): its own row in the top-left menu, 3 categories, immediate help first ──
  // An entry: { n: name, d: favicon domain, u: page, note: short words, tel: [[label, href], ...] }
  // Every number was checked on the organisation's own site on 2026-12-25.
  var MENTAL = [
    ['🆘 IMMEDIATE HELP', [
      { n: 'Emergency services — call 999', d: 'nhs.uk', u: 'https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/', note: 'If a life is at risk, call now', tel: [['📞 Call 999', 'tel:999']] },
      { n: 'Samaritans', d: 'samaritans.org', u: 'https://www.samaritans.org/how-we-can-help/contact-samaritan/', note: 'Free, day or night, 365 days a year', tel: [['📞 Call 116 123', 'tel:116123']] },
      { n: 'Shout — text support', d: 'giveusashout.org', u: 'https://giveusashout.org/get-help/', note: 'Free, 24/7. Text the word SHOUT', tel: [['💬 Text SHOUT to 85258', 'sms:85258?&body=SHOUT']] },
      { n: 'NHS 111 — mental health option', d: 'nhs.uk', u: 'https://www.nhs.uk/nhs-services/mental-health-services/where-to-get-urgent-help-for-mental-health/', note: 'Call 111 and choose the mental health option', tel: [['📞 Call 111', 'tel:111']] },
      { n: 'Oxleas NHS — help in a crisis', d: 'oxleas.nhs.uk', u: 'https://oxleas.nhs.uk/help-in-a-crisis', note: 'Greenwich, Bexley, Bromley. Now: call NHS 111, choose the mental health option', tel: [['📞 Call 111', 'tel:111']] },
      { n: 'South London NHS crisis support on WhatsApp', d: 'oxleas.nhs.uk', u: 'https://oxleas.nhs.uk/help-in-a-crisis', note: 'Message 0303 330 1511 on WhatsApp' },
      { n: 'Hestia — London Crisis Support Directory', d: 'hestia.org', u: 'https://www.hestia.org/hestia-london-crisis-support-directory', note: 'Crisis cafes across London, by borough' }
    ]],
    ['🧔 FOR MEN', [
      { n: 'CALM', d: 'thecalmzone.net', u: 'https://www.thecalmzone.net/get-support/suicide/helpline', note: 'Helpline and webchat, 5pm to midnight every day', tel: [['📞 Call 0800 58 58 58', 'tel:0800585858']] },
      { n: "Andy's Man Club", d: 'andysmanclub.co.uk', u: 'https://andysmanclub.co.uk/', note: 'Free talking groups for men, Mondays 7pm' },
      { n: "Men's Sheds", d: 'menssheds.org.uk', u: 'https://menssheds.org.uk/', note: 'Men meeting up to make things and talk' },
      { n: 'ManKind Initiative', d: 'mankind.org.uk', u: 'https://mankind.org.uk/', note: 'For men facing domestic abuse, Mon–Fri 10am–4pm', tel: [['📞 Call 0808 800 1170', 'tel:08088001170']] },
      { n: 'Mind Side by Side', d: 'sidebyside.mind.org.uk', u: 'https://sidebyside.mind.org.uk/', note: 'Online community, open day and night' },
      { n: 'NHS Talking Therapies', d: 'nhs.uk', u: 'https://www.nhs.uk/service-search/mental-health/find-an-nhs-talking-therapies-service/', note: 'Sign yourself up online, talking not pills' },
      { n: 'SMART Recovery UK', d: 'smartrecovery.org.uk', u: 'https://smartrecovery.org.uk/', note: 'Meetings to cut down drink and drugs' },
      { n: 'Blue Cross — pet loss support', d: 'bluecross.org.uk', u: 'https://www.bluecross.org.uk/pet-loss-support', note: 'Every day, 8.30am to 8.30pm', tel: [['📞 Call 0800 096 6606', 'tel:08000966606']] }
    ]],
    ['👩 FOR WOMEN', [
      { n: "Women's Aid", d: 'womensaid.org.uk', u: 'https://womensaid.org.uk/information-support/', note: 'Information and support for women' },
      { n: 'Refuge — National Domestic Abuse Helpline', d: 'nationaldahelpline.org.uk', u: 'https://www.nationaldahelpline.org.uk/', note: 'Free, 24 hours a day', tel: [['📞 Call 0808 2000 247', 'tel:08082000247']] },
      { n: 'Mind', d: 'mind.org.uk', u: 'https://www.mind.org.uk/', note: 'Mental health information line, Mon–Fri 9am–6pm', tel: [['📞 Call 0300 123 3393', 'tel:03001233393']] },
      { n: 'Rape Crisis England & Wales', d: 'rapecrisis.org.uk', u: 'https://rapecrisis.org.uk/', note: 'Free support line, 24/7', tel: [['📞 Call 0808 500 2222', 'tel:08085002222']] },
      { n: 'Mind Side by Side', d: 'sidebyside.mind.org.uk', u: 'https://sidebyside.mind.org.uk/', note: 'Online community, open day and night' },
      { n: 'NHS Talking Therapies', d: 'nhs.uk', u: 'https://www.nhs.uk/service-search/mental-health/find-an-nhs-talking-therapies-service/', note: 'Sign yourself up online, talking not pills' },
      { n: 'SMART Recovery UK', d: 'smartrecovery.org.uk', u: 'https://smartrecovery.org.uk/', note: 'Meetings to cut down drink and drugs' },
      { n: 'Blue Cross — pet loss support', d: 'bluecross.org.uk', u: 'https://www.bluecross.org.uk/pet-loss-support', note: 'Every day, 8.30am to 8.30pm', tel: [['📞 Call 0800 096 6606', 'tel:08000966606']] }
    ]]
  ];

  // Real brand icons added under the text lists of these top-left groups (the text lists stay as they are).
  // Same favicon way as the BANKS icons. An APPS id opens that app the same way its text row does.
  var GROUP_ICONS = {
    '🗺️ MAPS': [['ventusky.com', 'ventusky'], ['windy.com', 'windy'], ['map.blitzortung.org', 'blitz'], ['earth.nullschool.net', 'nullschool'], ['zoom.earth', 'zoomearth']],
    '🚲 BIG BIKE SHOPS': [['comptoncycles.co.uk', 'compton'], ['evanscycles.com', 'evans'], ['halfords.com', 'halfords'], ['tredz.co.uk', 'tredz'],
      ['leisurelakesbikes.com', 'leisure'], ['sigmasports.com', 'sigma'], ['rutlandcycling.com', 'rutland'], ['rosebikes.com', 'rose']],
    '🔧 BIKE BUILDER': [['parktool.com', 'parktool'], ['sheldonbrown.com', 'sheldon'], ['shimano.com', 'shimano']]
  };

  var CSS = [
    ':root{--rvd-neon:#00ff41;--rvd-yellow:#ffe600;--rvd-bg:#07090a}',
    // room for the taskbar and the round corner buttons above it, so the end of the page is never under them
    'body{padding-bottom:120px}',
    /* notch (top-left) */
    '#rvd-notch{position:fixed;top:10px;left:10px;z-index:1600;padding:7px 14px;background:#000;border:1px solid var(--rvd-neon);',
    'border-radius:0 0 12px 12px;color:var(--rvd-neon);font:900 13px/1 ui-monospace,monospace;letter-spacing:2px;cursor:pointer;',
    'box-shadow:0 0 12px rgba(0,255,65,.35);user-select:none}',
    '#rvd-notch:hover{background:#021a08}',
    '#rvd-menu{position:fixed;top:44px;left:10px;z-index:2000002;width:300px;max-height:calc(100vh - 110px);overflow-y:auto;',
    'background:#0b0d0e;border:1px solid #1f3a26;border-radius:10px;padding:6px;display:none;',
    'box-shadow:0 14px 40px rgba(0,0,0,.75);font:12px ui-monospace,monospace}',
    '#rvd-menu.open{display:block}',
    '#rvd-menu .rvd-mi{display:flex;justify-content:space-between;align-items:center;width:100%;text-align:left;',
    'background:none;border:0;color:#cfe;font:inherit;letter-spacing:1px;padding:10px;border-radius:6px;cursor:pointer}',
    '#rvd-menu .rvd-mi:hover{background:rgba(0,255,65,.08);color:#fff}',
    "#rvd-menu .rvd-grp::after{content:'\\25B8';color:#4a6;transition:transform .2s}",
    '#rvd-menu .rvd-grp.open::after{transform:rotate(90deg)}',
    '#rvd-menu .rvd-sub{display:none;margin:0 0 4px 10px;border-left:1px solid #1f3a26;padding-left:4px}',
    '#rvd-menu .rvd-sub.open{display:block}',
    '#rvd-menu .rvd-sub .rvd-mi{color:#9ab;font-size:11px;padding:8px 10px}',
    '#rvd-menu .rvd-sep{border-top:1px solid #1f3a26;margin:5px 4px}',
    '#rvd-menu .rvd-gold{color:var(--rvd-yellow)}',
    '#rvd-menu .rvd-ico{display:inline-flex;width:22px;justify-content:center;flex:none;margin-right:6px}',
    '#rvd-menu .rvd-mi{justify-content:flex-start}#rvd-menu .rvd-grp{justify-content:space-between}',
    '#rvd-menu .rvd-lbl{flex:1;min-width:0;white-space:normal;overflow-wrap:anywhere}',
    '@media (max-width:640px){#rvd-menu{width:calc(100vw - 20px);max-height:calc(100vh - 120px)}}',
    /* mental health rows: real logo + name + tappable phone / text links */
    '#rvd-menu .rvd-mh-cat{padding:8px 6px 2px;color:#7fdc9a;font-size:12px;letter-spacing:1px}',
    '#rvd-menu .rvd-mh{display:flex;align-items:center;gap:8px;margin:4px 2px;padding:4px 6px;background:#101417;border:1px solid #1f3a26;border-radius:10px}',
    '#rvd-menu .rvd-mh>img,#rvd-menu .rvd-mh>span{width:30px;height:30px;border-radius:6px;object-fit:contain;flex:none;background:#fff;display:flex;align-items:center;justify-content:center;color:#000}',
    '#rvd-menu .rvd-mh-txt{flex:1;min-width:0;display:flex;flex-direction:column}',
    '#rvd-menu .rvd-mh-name{display:flex;align-items:center;justify-content:flex-start;text-align:left;min-height:40px;color:#cfe;text-decoration:none;font-size:12px;line-height:1.3;overflow-wrap:anywhere}',
    '#rvd-menu .rvd-mh-name:hover,#rvd-menu .rvd-mh-name:focus-visible{color:#fff;text-decoration:underline}',
    '#rvd-menu .rvd-mh-note{color:#789;font-size:10px;line-height:1.3;padding-bottom:4px}',
    '#rvd-menu .rvd-mh-tels{display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 4px}',
    '#rvd-menu .rvd-mh-tel{display:inline-flex;align-items:center;min-height:40px;padding:0 12px;border:1px solid var(--rvd-neon);border-radius:8px;',
    'color:var(--rvd-neon);text-decoration:none;font-weight:700;font-size:12px;background:#052}',
    '#rvd-menu .rvd-mh-tel:hover,#rvd-menu .rvd-mh-tel:focus-visible{background:#084;color:#fff}',
    '@media (pointer:coarse){#rvd-menu .rvd-mh-name,#rvd-menu .rvd-mh-tel{min-height:46px}}',
    /* bottom corners */
    '.rvd-corner{position:fixed;bottom:62px;z-index:1600;display:flex;gap:8px}',
    '#rvd-bl{left:12px}#rvd-br{right:12px}',
    'html.rvp-open .rvd-corner{display:none}', /* the popcorn window has its own corners */
    '.rvd-cbtn{width:46px;height:46px;border-radius:50%;border:1px solid var(--rvd-neon);background:#000;font-size:21px;',
    'line-height:1;cursor:pointer;box-shadow:0 0 12px rgba(0,255,65,.35);padding:0;transition:transform .15s}',
    '.rvd-cbtn:hover{transform:scale(1.1)}',
    /* PB1 🍿 — popped with love: butter-gold glow, soft lub-dub heartbeat
       (animates `scale`, so hover can still tilt with `rotate`), tiny ❤ badge */
    '.rvd-cbtn.rvd-pb1{position:relative;width:52px;height:52px;font-size:24px;border:2px solid #ffcf5a;',
    'background:radial-gradient(circle at 34% 28%,rgba(255,243,214,.22),transparent 42%),radial-gradient(circle at 50% 60%,#3a2100,#160800 72%);',
    'box-shadow:0 0 14px rgba(255,190,80,.5),0 0 30px rgba(255,77,125,.18),inset 0 0 10px rgba(255,207,90,.25);',
    'animation:rvdPb1Beat 2.8s infinite ease-in-out;transition:rotate .45s cubic-bezier(.34,1.56,.64,1),translate .45s cubic-bezier(.34,1.56,.64,1),box-shadow .3s}',
    ".rvd-cbtn.rvd-pb1::after{content:'\\2764';position:absolute;top:-1px;right:-1px;font-size:11px;line-height:1;color:#ff4d7d;",
    'text-shadow:0 0 6px rgba(255,77,125,.85);animation:rvdPb1Beat 2.8s infinite ease-in-out;pointer-events:none}',
    '.rvd-cbtn.rvd-pb1:hover,.rvd-cbtn.rvd-pb1:focus-visible{transform:none;rotate:-10deg;translate:0 -3px;outline:none;',
    'box-shadow:0 0 22px rgba(255,207,90,.85),0 0 44px rgba(255,77,125,.4),inset 0 0 12px rgba(255,207,90,.35)}',
    '@keyframes rvdPb1Beat{0%,100%{scale:1}10%{scale:1.09}20%{scale:.98}30%{scale:1.06}44%{scale:1}}',
    '.rvd-pb1-float{position:fixed;z-index:2000003;pointer-events:none;font-size:17px;line-height:1;',
    'animation:rvdPb1Float 1.1s cubic-bezier(.2,.7,.3,1) forwards}',
    '@keyframes rvdPb1Float{0%{opacity:0;transform:translate(-50%,-50%) scale(.4)}15%{opacity:1}',
    '100%{opacity:0;transform:translate(calc(-50% + var(--dx,0px)),calc(-50% + var(--dy,-70px))) scale(1.1) rotate(var(--rot,0deg))}}',
    '@media (prefers-reduced-motion:reduce){.rvd-cbtn.rvd-pb1,.rvd-cbtn.rvd-pb1::after{animation:none}.rvd-pb1-float{display:none}}',
    /* taskbar (bottom-middle) */
    '#rvd-taskbar{position:fixed;left:0;right:0;bottom:0;height:46px;z-index:2000001;display:flex;align-items:center;gap:6px;',
    'padding:0 8px;background:rgba(0,0,0,.92);border-top:1px solid var(--rvd-neon);box-shadow:0 -4px 18px rgba(0,255,65,.18);',
    'font:12px ui-monospace,monospace}',
    '#rvd-start{flex:none;height:32px;padding:0 12px;border:1px solid var(--rvd-yellow);border-radius:6px;background:#000;',
    'color:var(--rvd-yellow);font:900 12px ui-monospace,monospace;letter-spacing:1px;cursor:pointer}',
    '#rvd-tasks{flex:1;display:flex;justify-content:center;gap:6px;overflow-x:auto;scrollbar-width:none}',
    '#rvd-tasks::-webkit-scrollbar{display:none}',
    '.rvd-task{flex:none;max-width:170px;height:32px;padding:0 10px;border:1px solid #2a4;border-radius:6px;background:#031;',
    'color:#cfe;font:inherit;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rvd-task.front{background:#063;border-color:var(--rvd-neon);color:#fff}',
    '.rvd-task.min{opacity:.55}',
    '#rvd-shot{flex:none;height:32px;min-width:36px;border:1px solid #2a4;border-radius:6px;background:#031;color:#cfe;font-size:16px;cursor:pointer;padding:0 6px}',
    '#rvd-shot:hover{background:#063}',
    '#rvd-clock{flex:none;color:var(--rvd-neon);min-width:44px;text-align:right}',
    /* windows */
    '.rvd-win{position:fixed;z-index:1100;display:flex;flex-direction:column;min-width:260px;min-height:160px;background:#000;',
    'border:1px solid var(--rvd-neon);border-radius:10px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.8),0 0 16px rgba(0,255,65,.25)}',
    '.rvd-win.min{display:none}',
    '.rvd-win.max{left:0!important;top:0!important;width:100%!important;height:calc(100% - 46px)!important;border-radius:0}',
    '.rvd-bar{flex:none;display:flex;align-items:center;gap:6px;height:34px;padding:0 4px 0 10px;background:#031a0a;',
    'color:#cfe;font:12px ui-monospace,monospace;cursor:move;user-select:none;touch-action:none}',
    '.rvd-title{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rvd-bar button{width:30px;height:26px;border:0;border-radius:5px;background:none;color:var(--rvd-neon);',
    'font:14px/1 ui-monospace,monospace;cursor:pointer}',
    '.rvd-bar button:hover{background:rgba(0,255,65,.12)}',
    '.rvd-bar button.rvd-x:hover{background:#600;color:#fff}',
    '.rvd-win iframe{flex:1;width:100%;border:0;background:#000}',
    '.rvd-grip{position:absolute;right:0;bottom:0;width:18px;height:18px;cursor:nwse-resize;touch-action:none;',
    'background:linear-gradient(135deg,transparent 50%,var(--rvd-neon) 50%);opacity:.6}',
    '.rvd-win.max .rvd-grip{display:none}',
    'body.rvd-dragging iframe{pointer-events:none}',
    'body.rvd-dragging{user-select:none}',
    /* short screens (panoramic, phones on their side): slimmer title bars */
    '@media (max-height:520px){.rvd-bar{height:28px}.rvd-bar button{height:22px;font-size:13px}}',
    '.rvd-win:fullscreen{border:0;border-radius:0}',
    '@media (max-width:640px){#rvd-notch{font-size:11px;padding:6px 10px}.rvd-cbtn{width:42px;height:42px;font-size:19px}',
    '#rvd-start{padding:0 8px}}',
    /* search by us */
    '#rvd-menu .rvd-search{padding:4px 4px 6px}',
    '#rvd-menu .rvd-search input{width:100%;min-height:40px;padding:8px 10px;background:#0b0d0e;color:#cfe;border:1px solid #1f3a26;border-radius:10px;font:13px ui-monospace,monospace}',
    '#rvd-menu .rvd-search input:focus{outline:none;border-color:var(--rvd-neon)}',
    '#rvd-menu .rvd-sres{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:5px;padding:6px 0 2px}',
    '#rvd-menu .rvd-sres .rvl-chip.rvd-own{border-color:#6b5a14;background:#17140a}',
    '#rvd-menu .rvd-sres .rvd-sinfo{grid-column:1/-1;color:#789;font:11px ui-monospace,monospace;padding:2px 4px}',
    /* icon grids inside the notch menu */
    '.rvd-iconbox .rvd-sec,#rvd-menu .rvd-sec{padding:4px 6px 0;color:#4a6;font-size:15px;line-height:1}',
    '.rvd-iconbox .rvd-grid,#rvd-menu .rvd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(50px,1fr));gap:6px;padding:6px 4px 8px}',
    '.rvd-iconbox .rvd-ib,#rvd-menu .rvd-ib{display:flex;align-items:center;justify-content:center;aspect-ratio:1;min-height:46px;padding:0;',
    'background:#101417;border:1px solid #1f3a26;border-radius:10px;cursor:pointer;color:#cfe;font:900 18px ui-monospace,monospace}',
    '.rvd-iconbox .rvd-ib:hover,.rvd-iconbox .rvd-ib:focus-visible,#rvd-menu .rvd-ib:hover,#rvd-menu .rvd-ib:focus-visible{background:#052;border-color:var(--rvd-neon);outline:none;transform:scale(1.06)}',
    '.rvd-iconbox .rvd-ib img,#rvd-menu .rvd-ib img{width:30px;height:30px;border-radius:6px;object-fit:contain;pointer-events:none}',
    /* fingers: bigger, further apart tap targets on touch screens (taskbar stays 46px tall) */
    '@media (pointer:coarse){',
    '#rvd-notch{min-height:44px;display:flex;align-items:center;padding:0 16px}',
    '#rvd-menu{top:58px}#rvd-menu .rvd-mi{min-height:46px}',
    '#rvd-menu .rvd-grid{grid-template-columns:repeat(auto-fill,minmax(56px,1fr));gap:8px}#rvd-menu .rvd-ib{min-height:54px}',
    '.rvd-corner{gap:14px}.rvd-cbtn{width:54px;height:54px;font-size:24px}.rvd-cbtn.rvd-pb1{width:60px;height:60px;font-size:27px}',
    '.rvd-bar{height:44px}.rvd-bar button{width:44px;height:38px;font-size:17px}',
    '.rvd-grip{width:34px;height:34px}',
    '#rvd-start{height:38px;padding:0 14px}.rvd-task{height:38px}#rvd-shot{height:38px;min-width:44px}',
    '}',
    '@media (pointer:coarse) and (max-height:520px){.rvd-bar{height:36px}.rvd-bar button{width:40px;height:32px}.rvd-cbtn{width:46px;height:46px}.rvd-cbtn.rvd-pb1{width:50px;height:50px}}'
  ].join('');

  var PHONE = function () { return window.innerWidth < 700; };
  var wins = {}, zTop = 1100, cascade = 0;
  var tasksEl;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function realTab(src) {
    var a = document.createElement('a');
    a.href = url(src); a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.setAttribute('data-rv-nolayer', '');
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* ── windows ── */
  // full-size windows sit above the corner widgets (the useRbox R is z 999999);
  // the notch menu stays above everything so the taskbar's start button works
  var MAX_Z = 1000000;
  function applyZ(w) { w.el.style.zIndex = (w.el.classList.contains('max') ? MAX_Z : 0) + w.z; }
  function front(w) {
    Object.keys(wins).forEach(function (k) { wins[k].task.classList.remove('front'); });
    if (!w) return;
    if (zTop > 1500) { // renumber so normal windows stay under the corners and menus
      Object.keys(wins).map(function (k) { return wins[k]; })
        .sort(function (a, b) { return a.z - b.z; })
        .forEach(function (x, i) { x.z = 1100 + i; applyZ(x); });
      zTop = 1100 + Object.keys(wins).length;
    }
    w.z = ++zTop;
    applyZ(w);
    w.task.classList.add('front');
  }
  function isFront(w) {
    return w.task.classList.contains('front') && !w.el.classList.contains('min');
  }
  // Back button (rvView.backPush, 2026-12-12): Back minimises the window you are looking at,
  // to the taskbar, so nothing is lost; the page itself stays where it is
  function backOn(w) {
    if (w.backId || !window.rvView || !rvView.backPush) return;
    w.backId = rvView.backPush(function () { w.backId = 0; minimise(w, true); });
  }
  function backOff(w) {
    if (!w.backId) return;
    var id = w.backId; w.backId = 0;
    if (window.rvView && rvView.backDrop) rvView.backDrop(id);
  }
  function minimise(w, fromBack) {
    if (!fromBack) backOff(w);
    w.el.classList.add('min'); w.task.classList.add('min'); w.task.classList.remove('front');
  }
  function restore(w) { w.el.classList.remove('min'); w.task.classList.remove('min'); front(w); backOn(w); }
  function close(w) {
    backOff(w);
    w.el.remove(); w.task.remove();
    delete wins[w.id];
  }
  function setMax(w, on) {
    if (w.el.classList.contains('max') === !!on) return;
    w.el.classList.toggle('max', !!on);
    applyZ(w);
  }
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function frameCmd(w, cmd) {
    function send() {
      try { w.frame.contentWindow.postMessage({ type: 'rudventur-popcorn-cmd', cmd: cmd }, location.origin); } catch (e) {}
    }
    var ready = false;
    try { var doc = w.frame.contentDocument; ready = !!doc && doc.readyState === 'complete' && doc.URL !== 'about:blank'; } catch (e) {}
    if (ready) send(); else w.frame.addEventListener('load', function () { setTimeout(send, 300); }, { once: true });
  }
  // the popcorn window's full screen choices — only ever called from a tap or click
  function popcornView(mode) {
    var w = wins.popcorn;
    if (mode === 'normal') {
      if (!w) return;
      if (fsEl() === w.el) {
        var ex = document.exitFullscreen || document.webkitExitFullscreen;
        try { if (ex) Promise.resolve(ex.call(document)).catch(function () {}); } catch (e) {}
      }
      if (!PHONE()) setMax(w, false);
      frameCmd(w, 'normal');
      return;
    }
    w = w ? (restore(w), w) : open('popcorn');
    if (!w) return;
    setMax(w, true);
    if (mode === 'fullscreen' || mode === 'camera') {
      var fn = w.el.requestFullscreen || w.el.webkitRequestFullscreen;
      try { if (fn) Promise.resolve(fn.call(w.el)).catch(function () {}); } catch (e) {}
    }
    if (mode === 'camera') frameCmd(w, 'camera-fill');
  }
  // the Popcorn Hub inside its window asks for 'max' / 'normal'
  window.addEventListener('message', function (ev) {
    if (ev.origin !== location.origin) return;
    var d = ev.data || {};
    if (d.type !== 'rudventur-popcorn-view') return;
    Object.keys(wins).forEach(function (k) {
      var w = wins[k];
      if (w.frame.contentWindow !== ev.source) return;
      if (d.mode === 'max') { if (w.el.classList.contains('min')) restore(w); setMax(w, true); front(w); }
      else if (d.mode === 'normal' && !PHONE()) {
        if (fsEl() === w.el) {
          var ex = document.exitFullscreen || document.webkitExitFullscreen;
          try { if (ex) Promise.resolve(ex.call(document)).catch(function () {}); } catch (e) {}
        }
        setMax(w, false);
      }
    });
  });

  function toggleMax(w, deviceFullscreen) {
    // phones: windows are always full size, so ⛶ switches device fullscreen on/off
    if (PHONE() && deviceFullscreen && window.rvView) {
      var fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      var cur = rvView.current();
      rvView.set(fs ? 'normal' : (cur && cur !== 'normal' ? cur : 'panoramic'));
      return;
    }
    var on = !w.el.classList.contains('max');
    w.el.classList.toggle('max', on);
    applyZ(w);
    if (on && deviceFullscreen && window.rvView) {
      var m = rvView.current();
      rvView.set(m && m !== 'normal' ? m : 'panoramic');
    }
  }

  function ex(node, text) { node.setAttribute('data-explain', text); }

  function open(id) {
    var app = APPS[id];
    if (!app) return;
    if (app.via) {
      var tw = wins[app.via];
      if (tw) {
        restore(tw);
        try { tw.frame.contentWindow.postMessage({ rvTranslator: app.msg }, '*'); } catch (e) {}
        return;
      }
      var lang = ''; try { lang = localStorage.getItem('rvUserLang') || ''; } catch (e) {}
      openWin(app.via, app.query + (lang ? '&lang=' + encodeURIComponent(lang) : ''));
      return;
    }
    openWin(id, '');
  }

  function openWin(id, query) {
    var app = APPS[id];
    if (app.tab) { realTab(app.src); return; }
    if (wins[id]) { restore(wins[id]); return; }

    var vw = window.innerWidth, vh = window.innerHeight - 46;
    var w = Math.min(app.w || 800, vw - 40), h = Math.min(app.h || 600, vh - 40);
    var x = Math.max(10, Math.round((vw - w) / 2) + (cascade % 5) * 26 - 52);
    var y = Math.max(10, Math.round((vh - h) / 2) + (cascade % 5) * 26 - 52);
    if (app.fit && vh < 640 && vw > vh) {
      // wide, short screen (panoramic): fill the height and widen, so the
      // popcorn title and PIX (camera left, SPIN right) fit without scrolling
      h = vh - 12;
      w = Math.min(vw - 20, Math.max(app.w || 600, Math.round(h * 2.1)));
      x = Math.max(10, Math.round((vw - w) / 2));
      y = 6;
    }
    cascade++;

    var win = el('div', 'rvd-win');
    win.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
    var bar = el('div', 'rvd-bar');
    var title = el('span', 'rvd-title', app.icon + ' ' + app.title);
    var bOut = el('button', '', '↗'); bOut.title = 'Open in a real tab';
    var bMin = el('button', '', '_'); bMin.title = 'Minimise to the taskbar';
    var bMax = el('button', '', '⛶'); bMax.title = 'Full screen';
    var bX = el('button', 'rvd-x', '✕'); bX.title = 'Close';
    [bOut, bMin, bMax, bX].forEach(function (b) { b.type = 'button'; });
    ex(bOut, 'Opens ' + app.title + ' in a real browser tab and closes this window.'); ex(bMin, 'Minimises this window to the taskbar at the bottom; click its taskbar button to bring it back.');
    ex(bMax, 'Makes this window fill the screen, or back to its normal size.'); ex(bX, 'Closes the ' + app.title + ' window.');
    bar.appendChild(title); bar.appendChild(bOut); bar.appendChild(bMin); bar.appendChild(bMax); bar.appendChild(bX);
    var fr = document.createElement('iframe');
    // RUDVENTUR pages get only what they need (same list as the full-screen
    // layer in rvView.js); outside sites (Ventusky, Windy, …) get full screen only
    var perms = window.rvView && rvView.permissionsFor ? rvView.permissionsFor(url(app.src)) : [];
    fr.allow = (perms.length ? perms : ['fullscreen']).join('; ');
    fr.setAttribute('allowfullscreen', '');
    fr.src = url(app.src) + (query ? (app.src.indexOf('?') < 0 ? '?' : '&') + query : '');
    var grip = el('div', 'rvd-grip');
    win.appendChild(bar); win.appendChild(fr); win.appendChild(grip);
    document.body.appendChild(win);

    var task = el('button', 'rvd-task', '');
    task.appendChild(el('span', 'rvd-ti', app.icon));
    task.appendChild(el('span', 'rvd-tt', ' ' + app.title));
    task.title = app.title;
    task.type = 'button'; ex(task, 'Brings the ' + app.title + ' window to the front, or minimises it if it is already in front.');
    tasksEl.appendChild(task);

    var rec = { id: id, el: win, frame: fr, task: task };
    wins[id] = rec;
    backOn(rec);

    bOut.addEventListener('click', function () {
      var href = fr.src;
      try { href = fr.contentWindow.location.href; } catch (e) {}
      realTab(href); close(rec);
    });
    bMin.addEventListener('click', function () { minimise(rec); });
    bMax.addEventListener('click', function () { toggleMax(rec, true); });
    bX.addEventListener('click', function () { close(rec); });
    bar.addEventListener('dblclick', function (e) { if (e.target === bar || e.target === title) toggleMax(rec, false); });
    task.addEventListener('click', function () {
      if (win.classList.contains('min')) restore(rec);
      else if (isFront(rec)) minimise(rec);
      else front(rec);
    });
    win.addEventListener('pointerdown', function () { front(rec); });
    drag(bar, win, 'move');
    drag(grip, win, 'resize');

    if (PHONE()) win.classList.add('max');
    front(rec);
    return rec;
  }

  function drag(handle, win, kind) {
    handle.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.tagName === 'BUTTON' || win.classList.contains('max')) return;
      e.preventDefault();
      var sx = e.clientX, sy = e.clientY, r = win.getBoundingClientRect();
      document.body.classList.add('rvd-dragging');
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
      function move(ev) {
        var dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (kind === 'move') {
          var nx = Math.min(Math.max(r.left + dx, 40 - r.width), window.innerWidth - 60);
          var ny = Math.min(Math.max(r.top + dy, 0), window.innerHeight - 46 - 34);
          win.style.left = nx + 'px'; win.style.top = ny + 'px';
        } else {
          win.style.width = Math.max(260, r.width + dx) + 'px';
          win.style.height = Math.max(160, r.height + dy) + 'px';
        }
      }
      function up() {
        document.body.classList.remove('rvd-dragging');
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
        handle.removeEventListener('pointercancel', up);
      }
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', up);
      handle.addEventListener('pointercancel', up);
    });
  }

  // a click inside a window's iframe doesn't reach this page, but it does blur it
  window.addEventListener('blur', function () {
    setTimeout(function () {
      var a = document.activeElement;
      Object.keys(wins).forEach(function (k) { if (wins[k].frame === a) front(wins[k]); });
    }, 0);
  });


  // a favicon picture of a site, the same Google favicon source the BANKS icons use
  function favImg(dom, fallbackLetter) {
    var img = document.createElement('img');
    img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
    img.src = 'https://www.google.com/s2/favicons?sz=64&domain=' + encodeURIComponent(dom);
    img.addEventListener('error', function () { var sp = el('span', '', fallbackLetter || ''); img.replaceWith(sp); });
    return img;
  }
  // brand icon that opens an APPS entry the same way its text row does (window, or real tab)
  function appIconBtn(dom, id, done) {
    var a = APPS[id]; if (!a) return null;
    var b = el('button', 'rvd-ib'); b.type = 'button';
    b.title = a.title; b.setAttribute('aria-label', a.title);
    b.appendChild(favImg(dom, a.icon));
    b.addEventListener('click', function () { if (done) done(); open(id); });
    return b;
  }
  function fillMental(into) {
    MENTAL.forEach(function (cat) {
      into.appendChild(el('div', 'rvd-mh-cat', cat[0]));
      cat[1].forEach(function (e) {
        var row = el('div', 'rvd-mh');
        row.appendChild(favImg(e.d, e.n.charAt(0)));
        var txt = el('div', 'rvd-mh-txt');
        var a = document.createElement('a');
        a.className = 'rvd-mh-name'; a.href = e.u; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.textContent = e.n; a.setAttribute('data-rv-nolayer', '');
        txt.appendChild(a);
        if (e.note) txt.appendChild(el('div', 'rvd-mh-note', e.note));
        if (e.tel && e.tel.length) {
          var tels = el('div', 'rvd-mh-tels');
          e.tel.forEach(function (t) {
            var l = document.createElement('a'); l.className = 'rvd-mh-tel'; l.href = t[1]; l.textContent = t[0];
            l.setAttribute('aria-label', e.n + ': ' + t[0]);
            tels.appendChild(l);
          });
          txt.appendChild(tels);
        }
        row.appendChild(txt);
        into.appendChild(row);
      });
    });
  }

  // one icon button: an APPS id (opens that app) or [name, domain, optionalUrl] (real tab, the site's favicon)
  function iconBtn(item, done) {
    var b = el('button', 'rvd-ib'); b.type = 'button';
    if (typeof item === 'string') {
      var a = APPS[item]; if (!a) return null;
      b.textContent = a.icon; b.title = a.title; b.setAttribute('aria-label', a.title);
      b.addEventListener('click', function () { if (done) done(); open(item); });
      return b;
    }
    var name = item[0], dom = item[1], href = item[2] || ('https://' + dom + '/');
    b.title = name; b.setAttribute('aria-label', name + ' (opens in a new tab)');
    var img = document.createElement('img');
    img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
    img.src = 'https://www.google.com/s2/favicons?sz=64&domain=' + encodeURIComponent(dom);
    img.addEventListener('error', function () { img.remove(); b.textContent = name.charAt(0); });
    b.appendChild(img);
    b.addEventListener('click', function () { if (done) done(); realTab(href); });
    return b;
  }
  function fillIcons(into, sections, done) {
    sections.forEach(function (sec) {
      into.appendChild(el('div', 'rvd-sec', sec[0]));
      var grid = el('div', 'rvd-grid');
      sec[1].forEach(function (it) { var b = iconBtn(it, done); if (b) grid.appendChild(b); });
      into.appendChild(grid);
    });
  }
  // put one icon set ('banks' | 'weather' | 'social' | 'bikes' | 'search' | 'transport' | 'public' | 'help' | 'learn' | 'toolsai' | 'software' | 'network' | 'websites') into any element on any page
  function mountIcons(container, key) {
    ensureStyle();
    for (var i = 0; i < ICONSETS.length; i++) {
      if (ICONSETS[i][2] === key) { container.classList.add('rvd-iconbox'); fillIcons(container, ICONSETS[i][1]); return true; }
    }
    return false;
  }

  /* ── notch menu (top-left) ── */
  function buildNotch() {
    var notch = el('div', '', 'RUDVENTUR');
    notch.id = 'rvd-notch';
    notch.title = 'RUDVENTUR menu';
    var menu = el('div');
    menu.id = 'rvd-menu';
    function labelled(cls, icon, text) {
      var b = el('button', cls);
      b.type = 'button';
      var i = el('span', 'rvd-ico', icon);
      b.appendChild(i); b.appendChild(el('span', 'rvd-lbl', text));
      return b;
    }
    function group(icon, text) {
      var g = labelled('rvd-mi rvd-grp', icon, text);
      ex(g, 'Opens or closes this group of the menu.');
      var sub = el('div', 'rvd-sub');
      g.addEventListener('click', function (e) { e.stopPropagation(); g.classList.toggle('open'); sub.classList.toggle('open'); });
      return [g, sub];
    }
    // 🔎 search by us: one box over every service of the site, every icon menu and every country link
    var sbox = el('div', 'rvd-search');
    var sin = el('input'); sin.type = 'search'; sin.placeholder = '🔎 Search every service and link…';
    sin.setAttribute('aria-label', 'Search every service and link'); sin.autocomplete = 'off';
    var sres = el('div', 'rvd-sres');
    ex(sin, 'Searches all RudVentur services, the icon menus and the links of every country, so you do not need a search engine. Try: tax poland, bank, train, visa.');
    sbox.appendChild(sin); sbox.appendChild(sres);
    sbox.addEventListener('click', function (e) { e.stopPropagation(); });
    menu.appendChild(sbox);
    var sidx = null;
    var SECTION_WORDS = { sos: 'emergency health', gov: 'government tax', go: 'transport maps travel', day: 'everyday', cit: 'citizen register visa residence citizenship' };
    function isOwn(a) { return !/^https?:/.test(a.src) || /rudventur\.github\.io/.test(a.src) || a.via; }
    function buildIndex() {
      var seen = {}, out = [];
      Object.keys(APPS).forEach(function (id) {
        var a = APPS[id]; if (a.tab && !isOwn(a)) return;
        out.push({ n: a.title, h: (a.title + ' ' + id + ' rudventur').toLowerCase(), own: isOwn(a), icon: a.icon, id: id });
        seen['app:' + id] = 1;
      });
      ICONSETS.forEach(function (set) {
        var label = set[0].replace(/^\S+\s/, '');
        set[1].forEach(function (sec) { sec[1].forEach(function (it) {
          if (typeof it === 'string') return;
          var href = it[2] || ('https://' + it[1] + '/'); if (seen[href]) return; seen[href] = 1;
          out.push({ n: it[0], h: (it[0] + ' ' + it[1] + ' ' + label).toLowerCase(), href: href, dom: it[1] });
        }); });
      });
      MENTAL.forEach(function (cat) { cat[1].forEach(function (e) {
        if (seen[e.u]) return; seen[e.u] = 1;
        out.push({ n: e.n, h: (e.n + ' ' + e.d + ' mental health ' + cat[0] + ' ' + (e.note || '')).toLowerCase(), href: e.u, dom: e.d });
      }); });
      if (window.rvLinks) {
        rvLinks.countries.forEach(function (c) {
          rvLinks.cats.forEach(function (cat) {
            (c[cat[0]] || []).forEach(function (it) {
              var href = it[2] || ('https://' + it[1] + '/'); if (seen[href]) return; seen[href] = 1;
              out.push({ n: it[0], h: (it[0] + ' ' + it[1] + ' ' + c.name + ' ' + c.code + ' ' + SECTION_WORDS[cat[0]]).toLowerCase(), href: href, dom: it[1], tag: c.flag });
            });
          });
        });
        rvLinks.getMine().forEach(function (m) {
          if (seen[m.u]) return; seen[m.u] = 1;
          var host = ''; try { host = new URL(m.u).hostname; } catch (e) {}
          out.push({ n: m.n, h: (m.n + ' ' + host + ' my').toLowerCase(), href: m.u, dom: host, tag: '⭐' });
        });
      }
      return out;
    }
    function resChip(r) {
      var b = el('button', 'rvl-chip' + (r.own ? ' rvd-own' : '')); b.type = 'button';
      b.title = r.n; b.setAttribute('aria-label', r.n);
      var ico = el('span', 'rvl-fav');
      if (r.icon) ico.textContent = r.icon;
      else {
        var img = document.createElement('img'); img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
        img.src = 'https://www.google.com/s2/favicons?sz=64&domain=' + encodeURIComponent(r.dom);
        img.addEventListener('error', function () { img.remove(); ico.textContent = r.n.charAt(0); });
        ico.appendChild(img);
      }
      b.appendChild(ico); b.appendChild(el('span', 'rvl-nm', (r.tag ? r.tag + ' ' : '') + r.n));
      if (r.href && window.rvLinks && rvLinks.isDown(r.href)) { b.classList.add('rvl-down'); b.disabled = true; b.title = r.n + ' — not working right now'; }
      b.addEventListener('click', function () { closeNotch(); if (r.id) open(r.id); else realTab(r.href); });
      return b;
    }
    function runSearch() {
      var q = sin.value.trim().toLowerCase();
      sres.textContent = '';
      if (!q) return;
      if (!window.rvLinks) { sres.appendChild(el('div', 'rvd-sinfo', 'Loading the links…')); return; }
      rvLinks.ensureStyle();
      var toks = q.split(/\s+/);
      var hits = sidx.filter(function (r) { return toks.every(function (t) { return r.h.indexOf(t) >= 0; }); });
      function inName(r) { var n = r.n.toLowerCase(); return toks.filter(function (t) { return n.indexOf(t) >= 0; }).length; }
      hits.sort(function (a, b) {
        return (b.own ? 1 : 0) - (a.own ? 1 : 0) || inName(b) - inName(a) ||
          (b.n.toLowerCase().indexOf(toks[0]) === 0 ? 1 : 0) - (a.n.toLowerCase().indexOf(toks[0]) === 0 ? 1 : 0);
      });
      hits.slice(0, 40).forEach(function (r) { sres.appendChild(resChip(r)); });
      sres.appendChild(el('div', 'rvd-sinfo', hits.length ? (hits.length > 40 ? 'Showing 40 of ' + hits.length + '. Add a word to narrow it down.' : hits.length + ' found.') : 'Nothing found here yet.'));
      var web = resChip({ n: 'Not here? Search the web for “' + sin.value.trim().slice(0, 40) + '”', h: '', dom: 'duckduckgo.com', href: 'https://duckduckgo.com/?q=' + encodeURIComponent(sin.value.trim()) });
      web.classList.add('rvd-web'); sres.appendChild(web);
    }
    var stimer = 0;
    sin.addEventListener('focus', function () {
      if (sidx) return;
      sidx = buildIndex();                       // our services and the icon menus at once
      withLinks(function () { sidx = buildIndex(); if (sin.value.trim()) runSearch(); rvLinks.loadStatus().then(function () { if (sin.value.trim()) runSearch(); }); });
    });
    sin.addEventListener('input', function () { clearTimeout(stimer); stimer = setTimeout(function () { if (!sidx) sidx = buildIndex(); runSearch(); }, 120); });
    // 🎃 every RudVentur service by icon
    var ownIds = Object.keys(APPS).filter(function (id) { var a = APPS[id]; return isOwn(a) && !a.via || id === 'keyboard' || id === 'chat'; });
    var allG = group('🎃', 'ALL RUDVENTUR SERVICES');
    ex(allG[0], 'Every RudVentur service as an icon. Hover or long-press an icon to see its name.');
    fillIcons(allG[1], [['🎃', ownIds]], closeNotch);
    menu.appendChild(allG[0]); menu.appendChild(allG[1]);
    MENU.forEach(function (grp) {
      var parts = grp[0].split(' ');
      var gs = group(parts[0], parts.slice(1).join(' '));
      var g = gs[0], sub = gs[1];
      grp[1].forEach(function (id) {
        var a = APPS[id];
        var b = labelled('rvd-mi', a.icon, a.title + (a.tab ? ' ↗' : ''));
        ex(b, a.tab ? 'Opens ' + a.title + ' in a new tab.' : 'Opens ' + a.title + ' in a window on this page.');
        b.addEventListener('click', function () { closeNotch(); open(id); });
        sub.appendChild(b);
      });
      if (GROUP_ICONS[grp[0]]) {
        var ig = el('div', 'rvd-grid');
        GROUP_ICONS[grp[0]].forEach(function (pair) { var ib = appIconBtn(pair[0], pair[1], closeNotch); if (ib) ig.appendChild(ib); });
        sub.appendChild(ig);
      }
      menu.appendChild(g); menu.appendChild(sub);
    });
    // 📲 install the app — sits between the site groups and the service icon menus (hides once installed)
    var inst = labelled('rvd-mi rvd-gold', '📲', 'INSTALL THE APP');
    inst.setAttribute('data-rv-install', '');
    ex(inst, 'Installs RUDVENTUR on your home screen as an app, or shows how to do it on your phone.');
    inst.addEventListener('click', function () { closeNotch(); if (window.rvView && rvView.install) rvView.install(); });
    if (window.rvView && rvView.installed && rvView.installed()) inst.style.display = 'none';
    menu.appendChild(inst);
    // 🔗 LINKS: the most important links of each country (embed/rvLinks.js, loaded the first time the row opens),
    // an inline "add my link" form, and the visitor's own links (kept in this browser only)
    var lk = group('🔗', 'LINKS');
    ex(lk[0], 'Opens the links tab: the most important links by country (emergency and health, government and tax, transport, everyday, and how to register as a citizen), plus your own links.');
    menu.appendChild(lk[0]); menu.appendChild(lk[1]);
    var lkState = 0; // 0 = not loaded, 1 = loading, 2 = built
    function withLinks(cb) {
      if (window.rvLinks) { cb(); return; }
      var s = document.createElement('script');
      s.src = url('embed/rvLinks.js?v=20261214-1');
      s.onload = cb;
      s.onerror = function () { lkState = 0; lk[1].textContent = ''; lk[1].appendChild(el('div', 'rvd-mi', 'Could not load the links. Check your connection and try again.')); };
      document.head.appendChild(s);
    }
    function buildLinks() {
      var sub = lk[1]; sub.textContent = '';
      var pageBtn = labelled('rvd-mi rvd-gold', '📄', 'Open the full Links page');
      ex(pageBtn, 'Opens the Links page in a window: every country, a search box and your own links.');
      pageBtn.addEventListener('click', function () { closeNotch(); open('links'); });
      sub.appendChild(pageBtn);
      // + add my link (inline form)
      var addG = group('➕', 'ADD MY LINK');
      ex(addG[0], 'Opens a small form to save a link of your own. It is kept in this browser only.');
      addG[1].appendChild(rvLinks.addForm(function () { /* the lists below redraw when they are opened */ }));
      sub.appendChild(addG[0]); sub.appendChild(addG[1]);
      // ⭐ my links
      var mineG = group('⭐', 'MY LINKS');
      ex(mineG[0], 'Your own links, kept in this browser only.');
      mineG[0].addEventListener('click', function () {
        if (!mineG[0].classList.contains('open')) return;
        mineG[1].textContent = ''; rvLinks.fillMine(mineG[1], { open: realTab, done: closeNotch });
      });
      sub.appendChild(mineG[0]); sub.appendChild(mineG[1]);
      // one row per country, filled when it is opened (so the menu stays quick)
      rvLinks.countries.forEach(function (c) {
        var g = group(c.flag, c.name);
        ex(g[0], 'Opens the most important links for ' + c.name + '.');
        g[0].addEventListener('click', function () {
          if (!g[0].classList.contains('open')) return;
          g[1].textContent = ''; rvLinks.fillCountry(g[1], c.code, { open: realTab, done: closeNotch });
        });
        sub.appendChild(g[0]); sub.appendChild(g[1]);
      });
      lkState = 2;
    }
    lk[0].addEventListener('click', function () {
      if (lkState !== 0 || !lk[0].classList.contains('open')) return;
      lkState = 1;
      lk[1].appendChild(el('div', 'rvd-mi', 'Loading…'));
      withLinks(function () { rvLinks.loadStatus().then(function () { buildLinks(); rvLinks.loadCommunity(); }); });
    });
    // 🪪 REGISTER AS A CITIZEN: one row per country, every link goes straight to the official government site
    var cz = group('🪪', 'REGISTER AS A CITIZEN');
    ex(cz[0], 'Opens a list of countries. Each one links to that country\'s official government pages for visas, residence, registering your address and becoming a citizen.');
    menu.appendChild(cz[0]); menu.appendChild(cz[1]);
    var czState = 0;
    function buildCitizen() {
      var sub = cz[1]; sub.textContent = '';
      sub.appendChild(el('div', 'rvl-empty', 'These open the official government sites. Rules differ and change: follow the official instructions.'));
      rvLinks.countries.forEach(function (c) {
        if (!c.cit || !c.cit.length) return;
        var g = group(c.flag, c.name);
        ex(g[0], 'Opens the official pages for visas, residence and citizenship in ' + c.name + '.');
        g[0].addEventListener('click', function () {
          if (!g[0].classList.contains('open')) return;
          g[1].textContent = ''; rvLinks.fillCitizen(g[1], c.code, { open: realTab, done: closeNotch });
        });
        sub.appendChild(g[0]); sub.appendChild(g[1]);
      });
      czState = 2;
    }
    cz[0].addEventListener('click', function () {
      if (czState !== 0 || !cz[0].classList.contains('open')) return;
      czState = 1; cz[1].appendChild(el('div', 'rvd-mi', 'Loading…'));
      withLinks(function () { rvLinks.ensureStyle(); rvLinks.loadStatus().then(buildCitizen); });
    });
    // 💚 MENTAL HEALTH: its own row, 3 categories (immediate help first, for men, for women)
    var mh = group('💚', 'MENTAL HEALTH');
    ex(mh[0], 'Opens mental health help in 3 parts: immediate help first, then for men, then for women. Phone numbers can be tapped to call.');
    fillMental(mh[1]);
    menu.appendChild(mh[0]); menu.appendChild(mh[1]);
    // icon-only service menus (same builder the home page tiles use: rvDesk.mountIcons).
    // The free and public service groups (FREE_PUBLIC) sit together under one 🌐 FREE & PUBLIC row.
    var fpGroup = null;
    ICONSETS.forEach(function (set) {
      var parts = set[0].split(' ');
      var gs = group(parts[0], parts.slice(1).join(' '));
      fillIcons(gs[1], set[1], closeNotch);
      if (FREE_PUBLIC.indexOf(set[2]) >= 0) {
        if (!fpGroup) {
          fpGroup = group('🌐', 'FREE & PUBLIC');
          ex(fpGroup[0], 'Opens or closes the free and public services: search, transport, public services, free help, learning, tools, software, network.');
          menu.appendChild(fpGroup[0]); menu.appendChild(fpGroup[1]);
        }
        fpGroup[1].appendChild(gs[0]); fpGroup[1].appendChild(gs[1]);
      } else {
        menu.appendChild(gs[0]); menu.appendChild(gs[1]);
      }
    });
    menu.appendChild(el('div', 'rvd-sep'));
    // view modes, same as the logo menu
    var v = labelled('rvd-mi rvd-grp', '🖥️', 'VIEW');
    ex(v, 'Shows the view choices: full screen layouts and popcorn window sizes.');
    var vs = el('div', 'rvd-sub');
    [['horizontal', 'Full screen — Landscape (locked wide)'], ['vertical', 'Full screen — Portrait (locked tall)'],
     ['panoramic', 'Full screen — Auto-rotate (follows phone)'], ['normal', 'Normal browser view']].forEach(function (m) {
      var b = labelled('rvd-mi', '🖥️', m[1]);
      ex(b, 'Switches the page view to ' + m[1] + '. The choice is remembered on this device.');
      b.addEventListener('click', function () { closeNotch(); if (window.rvView) rvView.set(m[0]); });
      vs.appendChild(b);
    });
    [['max', '🍿 Popcorn — Fill the Screen'], ['fullscreen', '🍿 Popcorn — True Full Screen'],
     ['camera', '📷 Popcorn — Full Screen Camera'], ['normal', '🍿 Popcorn — Normal Size']].forEach(function (m) {
      var b = labelled('rvd-mi', m[1].slice(0, 2), m[1].slice(3));
      ex(b, 'Opens the Popcorn Hub window at this size: ' + m[1].replace(/^\S+ Popcorn — /, '') + '.');
      b.addEventListener('click', function () { closeNotch(); popcornView(m[0]); });
      vs.appendChild(b);
    });
    v.addEventListener('click', function (e) { e.stopPropagation(); v.classList.toggle('open'); vs.classList.toggle('open'); });
    menu.appendChild(v); menu.appendChild(vs);
    menu.appendChild(el('div', 'rvd-sep'));
    var buy = labelled('rvd-mi rvd-gold', '⚡', 'Buy Pumpkin Electricity! 🎃');
    ex(buy, 'Supports RUDVENTUR: opens the Ko-fi page where you can buy the creator a coffee (pays for hosting and electricity).');
    buy.addEventListener('click', function () { closeNotch(); open('kofi'); });
    var kofi = labelled('rvd-mi rvd-gold', '☕', 'Ko-fi ↗');
    ex(kofi, 'Opens the RUDVENTUR Ko-fi page in a new tab.');
    kofi.addEventListener('click', function () { closeNotch(); open('kofi'); });
    menu.appendChild(buy); menu.appendChild(kofi);

    notch.addEventListener('click', function (e) { e.stopPropagation(); menu.classList.toggle('open'); });
    document.addEventListener('click', function (e) {
      if (!menu.contains(e.target) && e.target !== notch && e.target.id !== 'rvd-start' &&
        !(e.target.closest && e.target.closest('#rv-app-notch'))) closeNotch();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNotch(); });
    document.body.appendChild(notch);
    document.body.appendChild(menu);
    function closeNotch() { menu.classList.remove('open'); }
    return function () { menu.classList.toggle('open'); };
  }

  // PB1 love: a few hearts + kernels drift up from the 🍿 when it is tapped
  function pb1Burst(btn) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var r = btn.getBoundingClientRect();
    var bits = ['\u2764\uFE0F', '\uD83C\uDF7F', '\uD83D\uDC9B', '\uD83C\uDF7F', '\u2764\uFE0F'];
    bits.forEach(function (ch, i) {
      var s = el('span', 'rvd-pb1-float', ch);
      s.style.left = (r.left + r.width / 2) + 'px';
      s.style.top = (r.top + r.height / 2) + 'px';
      s.style.setProperty('--dx', Math.round((i - 2) * 20 + (Math.random() * 12 - 6)) + 'px');
      s.style.setProperty('--dy', Math.round(-55 - Math.random() * 45) + 'px');
      s.style.setProperty('--rot', Math.round(Math.random() * 50 - 25) + 'deg');
      s.style.animationDelay = (i * 45) + 'ms';
      document.body.appendChild(s);
      setTimeout(function () { s.remove(); }, 1400 + i * 45);
    });
  }

  function cornerBtn(parent, id) {
    var a = APPS[id];
    var b = el('button', 'rvd-cbtn', a.icon);
    b.type = 'button';
    ex(b, id === 'keyboard' ? 'Opens the translator with the on-screen keyboards for many languages; it types into the focused text box.' :
      id === 'chat' ? 'Opens the Chat tab of the translator: the public chat room, with every message translated into your language.' :
      id === 'popcorn' ? 'Opens the Popcorn Hub: popCoin wallet, PIX camera challenges, the bunker and tools.' : 'Opens ' + a.title + '.');
    b.title = a.title;
    if (id === 'popcorn') {
      b.classList.add('rvd-pb1');
      b.title = 'PB1 \u00B7 Popcorn Hub \u2014 freshly popped with \u2764\uFE0F';
      b.setAttribute('aria-label', 'Open the Popcorn Hub (PB1), made with love');
    }
    b.addEventListener('click', function () {
      // PB1 (bottom-right 🍿): open the Popcorn Hub. Inside the hub, PB2 opens
      // the bunker for secret movie making; the PIX PANEL tab is the pix describer
      // (emoji bandits + green scenery indicators on the camera feed).
      if (id === 'popcorn') pb1Burst(b);
      var w = wins[a.via || id];
      if (w && isFront(w) && !a.via) minimise(w); else open(id);
    });
    parent.appendChild(b);
  }


  // 📸 screenshot (everything on the page, iframes included, because the browser captures the screen itself).
  // Needs the browser's screen-capture feature: computers and Android. iPhones don't have it.
  function screenshot() {
    var md = navigator.mediaDevices;
    if (!md || !md.getDisplayMedia) { alert('This browser cannot take screenshots of a web page. On iPhone use the side button + volume up; on Android the power + volume down buttons.'); return; }
    md.getDisplayMedia({ video: { displaySurface: 'browser' }, preferCurrentTab: true, audio: false }).then(function (stream) {
      var vid = document.createElement('video'); vid.muted = true; vid.playsInline = true; vid.srcObject = stream;
      return vid.play().then(function () { return new Promise(function (r) { setTimeout(r, 350); }); }).then(function () {
        var c = document.createElement('canvas'); c.width = vid.videoWidth; c.height = vid.videoHeight;
        c.getContext('2d').drawImage(vid, 0, 0);
        stream.getTracks().forEach(function (t) { t.stop(); });
        c.toBlob(function (b) {
          var a = document.createElement('a'), d = new Date(), p = function (n) { return ('0' + n).slice(-2); };
          a.href = URL.createObjectURL(b);
          a.download = 'rudventur-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + '.png';
          document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        }, 'image/png');
      });
    }).catch(function () { /* the person closed the picker: nothing to do */ });
  }

  var styled = false;
  function ensureStyle() {
    if (styled) return; styled = true;
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  function init() {
    ensureStyle();

    var toggleNotch = buildNotch();

    var bl = el('div', 'rvd-corner'); bl.id = 'rvd-bl';
    cornerBtn(bl, 'keyboard'); cornerBtn(bl, 'chat');
    var br = el('div', 'rvd-corner'); br.id = 'rvd-br';
    cornerBtn(br, 'popcorn');

    var bar = el('div'); bar.id = 'rvd-taskbar';
    var start = el('button', '', ''); start.id = 'rvd-start'; start.type = 'button';
    start.appendChild(el('span', 'rvd-ti', '🎃')); start.appendChild(el('span', 'rvd-tt', ' RUDVENTUR'));
    start.title = 'RUDVENTUR menu'; ex(start, 'Opens the RUDVENTUR menu: view choices, popcorn window sizes and support links.');
    start.addEventListener('click', function (e) { e.stopPropagation(); toggleNotch(); });
    tasksEl = el('div'); tasksEl.id = 'rvd-tasks';
    var clock = el('div'); clock.id = 'rvd-clock';
    function tick() {
      var d = new Date();
      clock.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    }
    tick(); setInterval(tick, 10000);
    var shot = el('button', '', '📸'); shot.id = 'rvd-shot'; shot.type = 'button';
    shot.title = 'Screenshot: save a picture of this page'; shot.setAttribute('aria-label', 'Take a screenshot');
    ex(shot, 'Takes a screenshot. Your browser asks which screen or tab to share; the picture is saved to your downloads. Not available on iPhone: use the phone\'s own screenshot buttons there.');
    shot.addEventListener('click', screenshot);
    bar.appendChild(start); bar.appendChild(tasksEl); bar.appendChild(shot); bar.appendChild(clock);

    document.body.appendChild(bl); document.body.appendChild(br); document.body.appendChild(bar);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // pages that use the shared logo menu get the popcorn choices there too
  if (window.rvView && typeof rvView.addMenuItem === 'function') {
    [['max', '🍿 Popcorn — Fill the Screen'], ['fullscreen', '🍿 Popcorn — True Full Screen'],
     ['camera', '📷 Popcorn — Full Screen Camera'], ['normal', '🍿 Popcorn — Normal Size']].forEach(function (m) {
      rvView.addMenuItem({ id: 'desk-popcorn-' + m[0], label: m[1], onClick: function () { popcornView(m[0]); } });
    });
  }

  window.rvDesk = { open: open, apps: APPS, popcorn: popcornView, mountIcons: mountIcons };
})();
