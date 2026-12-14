/* rvLinks.js — the LINKS tab: the most important links of each country, plus "my links".

   One file, used in two places:
     - the top-left menu of the hub (embed/rvDesk.js builds a 🔗 LINKS group from it)
     - the full page  links.html  (rvLinks.mountPage)

   Every country has five sections:
     🚨 Emergency & health   🏛️ Government & tax   🚆 Transport & maps
     🛒 Everyday (news, weather, shops, banks)   🪪 Register as a citizen / resident

   HOW TO ENLIST A LINK (you): add ['Name', 'domain.tld'] or ['Name', 'domain.tld', 'https://full/address']
   to the country below. The picture is the site's own favicon; if it can't load the first letter shows.
   The order inside a section is the order of importance: put the most important first.

   HOW VISITORS ENROL THEIR OWN: "+ add my link" saves a link in this browser only (localStorage key
   rv_links_custom). Nothing is sent anywhere. "Copy" in the page gives you the list so you can
   enlist the good ones here.

   Rules change. These are starting points: always check the official page before you rely on it.
*/
(function () {
  'use strict';
  if (window.rvLinks) return;

  var SELF = document.currentScript;
  var HUB = SELF && SELF.src ? new URL('..', SELF.src).href : new URL('./', location.href).href;
  var VERSION = '2026-12-14';
  var KEY = 'rv_links_custom';
  var MAX_MINE = 200;

  // the five sections of every country
  var CATS = [
    ['sos', '🚨', 'Emergency & health'],
    ['gov', '🏛️', 'Government & tax'],
    ['go',  '🚆', 'Transport & maps'],
    ['day', '🛒', 'Everyday: news, weather, shops, banks'],
    ['cit', '🪪', 'Register as a citizen / resident']
  ];

  // code, flag, name, emergency numbers (text), then the sections
  var COUNTRIES = [
    { code: 'GB', flag: '🇬🇧', name: 'United Kingdom', em: '999 or 112 (police, ambulance, fire) · 111 non-urgent health',
      sos: [['NHS', 'nhs.uk'], ['NHS 111 online', '111.nhs.uk'], ['Police.uk', 'police.uk'], ['Samaritans', 'samaritans.org'], ['Citizens Advice', 'citizensadvice.org.uk'], ['Shelter', 'shelter.org.uk']],
      gov: [['GOV.UK', 'gov.uk'], ['HMRC (tax)', 'hmrc.gov.uk', 'https://www.gov.uk/government/organizations/hm-revenue-customs'], ['Driving and vehicles (DVLA)', 'dvla.gov.uk', 'https://www.gov.uk/browse/driving'], ['Companies House', 'companieshouse.gov.uk'], ['UK Parliament', 'parliament.uk'], ['Office for National Statistics', 'ons.gov.uk']],
      go:  [['Transport for London', 'tfl.gov.uk'], ['National Rail', 'nationalrail.co.uk'], ['Trainline', 'thetrainline.com'], ['Citymapper', 'citymapper.com'], ['Traveline (buses)', 'traveline.info'], ['National Express', 'nationalexpress.com']],
      day: [['BBC News', 'bbc.co.uk', 'https://www.bbc.co.uk/news'], ['Met Office', 'metoffice.gov.uk'], ['Tesco', 'tesco.com'], ['Sainsbury\'s', 'sainsburys.co.uk'], ['Royal Mail', 'royalmail.com'], ['Monzo', 'monzo.com'], ['Rightmove', 'rightmove.co.uk'], ['Gumtree', 'gumtree.com']],
      cit: [['Register to vote', 'gov.uk', 'https://www.gov.uk/register-to-vote'], ['Visas and immigration', 'gov.uk', 'https://www.gov.uk/browse/visas-immigration'], ['Become a British citizen', 'gov.uk', 'https://www.gov.uk/becoming-a-british-citizen'], ['EU Settlement Scheme', 'gov.uk', 'https://www.gov.uk/settled-status-eu-citizens-families'], ['Get a National Insurance number', 'gov.uk', 'https://www.gov.uk/apply-national-insurance-number'], ['Register with a GP', 'nhs.uk', 'https://www.nhs.uk/nhs-services/gps/how-to-register-with-a-gp-surgery/']] },

    { code: 'PL', flag: '🇵🇱', name: 'Poland', em: '112 · 999 ambulance · 997 police · 998 fire',
      sos: [['Pacjent.gov.pl (patient account)', 'pacjent.gov.pl'], ['NFZ (health fund)', 'nfz.gov.pl'], ['Government Security Centre (alerts)', 'rcb.gov.pl'], ['Policja', 'policja.pl'], ['Sanepid (sanitary inspection)', 'gis.gov.pl']],
      gov: [['gov.pl', 'gov.pl'], ['mObywatel', 'mobywatel.gov.pl'], ['Podatki.gov.pl (tax)', 'podatki.gov.pl'], ['ZUS (social insurance)', 'zus.pl'], ['Biznes.gov.pl (business)', 'biznes.gov.pl'], ['Sejm', 'sejm.gov.pl']],
      go:  [['PKP Intercity', 'intercity.pl'], ['Bilkom (PKP tickets)', 'bilkom.pl'], ['Jakdojade', 'jakdojade.pl'], ['ZTM Warszawa', 'ztm.waw.pl'], ['PolRegio', 'polregio.pl'], ['FlixBus', 'flixbus.pl']],
      day: [['IMGW weather', 'meteo.imgw.pl'], ['TVN24 news', 'tvn24.pl'], ['Biedronka', 'biedronka.pl'], ['Żabka', 'zabka.pl'], ['Allegro', 'allegro.pl'], ['OLX', 'olx.pl'], ['InPost (parcels)', 'inpost.pl'], ['PKO BP', 'pkobp.pl']],
      cit: [['Urząd do Spraw Cudzoziemców (foreigners office)', 'udsc.gov.pl'], ['Register your address and get a PESEL', 'gov.pl'], ['Citizenship and residence', 'gov.pl'], ['mObywatel (digital ID)', 'mobywatel.gov.pl']] },

    { code: 'DE', flag: '🇩🇪', name: 'Germany', em: '112 (ambulance, fire) · 110 police · 116 117 doctor on call',
      sos: [['Gesund.bund.de (health)', 'gesund.bund.de'], ['116117 (doctor on call)', '116117.de'], ['RKI (Robert Koch Institute)', 'rki.de'], ['Aponet (pharmacy finder)', 'aponet.de'], ['Telefonseelsorge', 'telefonseelsorge.de'], ['Polizei', 'polizei.de']],
      gov: [['Bund.de', 'bund.de'], ['ELSTER (tax)', 'elster.de'], ['Arbeitsagentur (jobs)', 'arbeitsagentur.de'], ['Deutsche Rentenversicherung', 'deutsche-rentenversicherung.de'], ['Bundesregierung', 'bundesregierung.de'], ['Bundestag', 'bundestag.de']],
      go:  [['Deutsche Bahn', 'bahn.de'], ['BVG Berlin', 'bvg.de'], ['MVG München', 'mvg.de'], ['HVV Hamburg', 'hvv.de'], ['FlixBus', 'flixbus.de'], ['Mitfahrgelegenheit BlaBlaCar', 'blablacar.de']],
      day: [['Tagesschau', 'tagesschau.de'], ['DWD weather', 'dwd.de'], ['REWE', 'rewe.de'], ['Lidl', 'lidl.de'], ['Deutsche Post', 'deutschepost.de'], ['Kleinanzeigen', 'kleinanzeigen.de'], ['Amazon', 'amazon.de'], ['Deutsche Bank', 'deutsche-bank.de']],
      cit: [['BAMF (migration and refugees office)', 'bamf.de'], ['Make it in Germany (official portal)', 'make-it-in-germany.com'], ['Bund.de (find your town hall to register an address)', 'bund.de'], ['Citizenship', 'bamf.de']] },

    { code: 'FR', flag: '🇫🇷', name: 'France', em: '112 · 15 ambulance (SAMU) · 17 police · 18 fire',
      sos: [['Ameli (health insurance)', 'ameli.fr'], ['Santé.fr', 'sante.fr'], ['3114 (suicide prevention)', '3114.fr'], ['Croix-Rouge', 'croix-rouge.fr'], ['Ministère de l\'Intérieur', 'interieur.gouv.fr']],
      gov: [['Service-Public.fr', 'service-public.fr'], ['Impots.gouv.fr (tax)', 'impots.gouv.fr'], ['FranceConnect (one login)', 'franceconnect.gouv.fr'], ['CAF (family benefits)', 'caf.fr'], ['France Travail (jobs)', 'francetravail.fr'], ['Assemblée nationale', 'assemblee-nationale.fr']],
      go:  [['SNCF Connect', 'sncf-connect.com'], ['RATP Paris', 'ratp.fr'], ['Ouigo', 'ouigo.com'], ['BlaBlaCar', 'blablacar.fr'], ['FlixBus', 'flixbus.fr']],
      day: [['France Info', 'francetvinfo.fr'], ['Météo-France', 'meteofrance.com'], ['Carrefour', 'carrefour.fr'], ['Leboncoin', 'leboncoin.fr'], ['La Poste', 'laposte.fr'], ['Fnac', 'fnac.com']],
      cit: [['Residence permits for foreigners', 'administration-etrangers-en-france.interieur.gouv.fr'], ['Immigration portal', 'immigration.interieur.gouv.fr'], ['Register to vote and other steps', 'service-public.fr'], ['France Services (help in person)', 'france-services.gouv.fr']] },

    { code: 'ES', flag: '🇪🇸', name: 'Spain', em: '112',
      sos: [['Sanidad (health ministry)', 'sanidad.gob.es'], ['Cruz Roja', 'cruzroja.es'], ['Farmacéuticos (find a pharmacy)', 'farmaceuticos.com'], ['Policía Nacional', 'policia.es'], ['DGT (traffic)', 'dgt.es']],
      gov: [['Administración.gob.es', 'administracion.gob.es'], ['Agencia Tributaria (tax)', 'agenciatributaria.es'], ['Seguridad Social', 'seg-social.es'], ['Cl@ve (one login)', 'clave.gob.es'], ['SEPE (jobs)', 'sepe.es'], ['BOE (official gazette)', 'boe.es']],
      go:  [['Renfe', 'renfe.com'], ['Metro de Madrid', 'metromadrid.es'], ['TMB Barcelona', 'tmb.cat'], ['ALSA (coaches)', 'alsa.es'], ['BlaBlaCar', 'blablacar.es']],
      day: [['RTVE news', 'rtve.es'], ['AEMET weather', 'aemet.es'], ['Mercadona', 'mercadona.es'], ['El Corte Inglés', 'elcorteingles.es'], ['Correos', 'correos.es'], ['Wallapop', 'wallapop.com']],
      cit: [['Extranjería (foreigners portal)', 'extranjeria.inclusion.gob.es'], ['Sede electrónica de la Policía (appointments)', 'sede.policia.gob.es'], ['Administración.gob.es (town hall registration, padrón)', 'administracion.gob.es'], ['Cl@ve (digital ID)', 'clave.gob.es']] },

    { code: 'IT', flag: '🇮🇹', name: 'Italy', em: '112 · 118 ambulance · 113 police · 115 fire',
      sos: [['Ministero della Salute', 'salute.gov.it'], ['Fascicolo Sanitario (health record)', 'fascicolosanitario.gov.it'], ['Protezione Civile', 'protezionecivile.gov.it'], ['Croce Rossa', 'cri.it'], ['Federfarma (pharmacies)', 'federfarma.it']],
      gov: [['Italia.it', 'italia.it'], ['Agenzia delle Entrate (tax)', 'agenziaentrate.gov.it'], ['INPS (social security)', 'inps.it'], ['SPID (digital identity)', 'spid.gov.it'], ['ANPR (population register)', 'anagrafenazionale.interno.it'], ['Normattiva (laws)', 'normattiva.it']],
      go:  [['Trenitalia', 'trenitalia.com'], ['Italo', 'italotreno.it'], ['ATM Milano', 'atm.it'], ['ATAC Roma', 'atac.roma.it'], ['FlixBus', 'flixbus.it']],
      day: [['RAI news', 'rainews.it'], ['Meteo Aeronautica', 'meteoam.it'], ['Esselunga', 'esselunga.it'], ['Coop', 'coop.it'], ['Poste Italiane', 'poste.it'], ['Subito', 'subito.it']],
      cit: [['Portale Immigrazione', 'portaleimmigrazione.it'], ['Ministero dell\'Interno (citizenship)', 'interno.gov.it'], ['ANPR (register as a resident)', 'anagrafenazionale.interno.it'], ['SPID (digital identity)', 'spid.gov.it']] },

    { code: 'NL', flag: '🇳🇱', name: 'Netherlands', em: '112 · 0900-8844 police (not urgent)',
      sos: [['Thuisarts (health advice)', 'thuisarts.nl'], ['Apotheek.nl', 'apotheek.nl'], ['RIVM (public health)', 'rivm.nl'], ['Politie', 'politie.nl'], ['113 (suicide prevention)', '113.nl']],
      gov: [['Overheid.nl', 'overheid.nl'], ['Belastingdienst (tax)', 'belastingdienst.nl'], ['DigiD (one login)', 'digid.nl'], ['MijnOverheid', 'mijnoverheid.nl'], ['UWV (work and benefits)', 'uwv.nl'], ['KVK (business register)', 'kvk.nl'], ['RDW (vehicles)', 'rdw.nl']],
      go:  [['NS (trains)', 'ns.nl'], ['9292 (journey planner)', '9292.nl'], ['GVB Amsterdam', 'gvb.nl'], ['FlixBus', 'flixbus.nl']],
      day: [['NOS news', 'nos.nl'], ['KNMI weather', 'knmi.nl'], ['Albert Heijn', 'ah.nl'], ['bol', 'bol.com'], ['Marktplaats', 'marktplaats.nl'], ['PostNL', 'postnl.nl']],
      cit: [['IND (immigration and naturalisation)', 'ind.nl'], ['Newcomers: government.nl', 'government.nl'], ['DigiD (digital ID)', 'digid.nl'], ['Register at your municipality (Rijksoverheid)', 'rijksoverheid.nl']] },

    { code: 'IE', flag: '🇮🇪', name: 'Ireland', em: '999 or 112',
      sos: [['HSE (health service)', 'hse.ie'], ['Citizens Information', 'citizensinformation.ie'], ['Samaritans Ireland', 'samaritans.ie'], ['Garda', 'garda.ie'], ['Irish Pharmacy Union', 'ipu.ie']],
      gov: [['gov.ie', 'gov.ie'], ['Revenue (tax)', 'revenue.ie'], ['MyGovID', 'mygovid.ie'], ['Social Welfare', 'gov.ie', 'https://www.gov.ie/en/department-of-social-protection/'], ['Road Safety Authority', 'rsa.ie'], ['Companies Registration Office', 'cro.ie'], ['Oireachtas (parliament)', 'oireachtas.ie']],
      go:  [['Irish Rail', 'irishrail.ie'], ['Bus Éireann', 'buseireann.ie'], ['Luas', 'luas.ie'], ['Transport for Ireland', 'transportforireland.ie']],
      day: [['RTÉ news', 'rte.ie'], ['Met Éireann weather', 'met.ie'], ['Tesco Ireland', 'tesco.ie'], ['Dunnes Stores', 'dunnesstores.com'], ['An Post', 'anpost.com'], ['DoneDeal', 'donedeal.ie']],
      cit: [['Irish Immigration', 'irishimmigration.ie'], ['Citizens Information (moving to Ireland)', 'citizensinformation.ie'], ['Department of Foreign Affairs (passports)', 'dfa.ie'], ['Register to vote', 'checktheregister.ie']] },

    { code: 'SE', flag: '🇸🇪', name: 'Sweden', em: '112 · 1177 health advice · 114 14 police (not urgent)',
      sos: [['1177 (health advice)', '1177.se'], ['Krisinformation', 'krisinformation.se'], ['Apoteket', 'apoteket.se'], ['Polisen', 'polisen.se'], ['Folkhälsomyndigheten', 'folkhalsomyndigheten.se']],
      gov: [['Sverige.se', 'sverige.se'], ['Skatteverket (tax)', 'skatteverket.se'], ['Försäkringskassan', 'forsakringskassan.se'], ['BankID', 'bankid.com'], ['Arbetsförmedlingen (jobs)', 'arbetsformedlingen.se'], ['Transportstyrelsen (vehicles)', 'transportstyrelsen.se'], ['Riksdagen', 'riksdagen.se']],
      go:  [['SJ (trains)', 'sj.se'], ['SL Stockholm', 'sl.se'], ['Västtrafik Göteborg', 'vasttrafik.se'], ['Skånetrafiken', 'skanetrafiken.se']],
      day: [['SVT news', 'svt.se'], ['SMHI weather', 'smhi.se'], ['ICA', 'ica.se'], ['Coop', 'coop.se'], ['PostNord', 'postnord.se'], ['Blocket', 'blocket.se']],
      cit: [['Migrationsverket (migration agency)', 'migrationsverket.se'], ['Skatteverket (register your address and get a personal number)', 'skatteverket.se'], ['BankID (digital ID)', 'bankid.com'], ['Sverige.se (moving to Sweden)', 'sverige.se']] },

    { code: 'PT', flag: '🇵🇹', name: 'Portugal', em: '112',
      sos: [['SNS (health service)', 'sns.gov.pt'], ['SNS 24', 'sns24.gov.pt'], ['DGS (health directorate)', 'dgs.pt'], ['INFARMED (medicines)', 'infarmed.pt'], ['Cruz Vermelha', 'cruzvermelha.pt'], ['PSP (police)', 'psp.pt']],
      gov: [['Portugal.gov.pt', 'portugal.gov.pt'], ['ePortugal', 'eportugal.gov.pt'], ['Portal das Finanças (tax)', 'portaldasfinancas.gov.pt'], ['Segurança Social', 'seg-social.pt'], ['IEFP (jobs)', 'iefp.pt'], ['IMT (vehicles and driving)', 'imt-ip.pt']],
      go:  [['CP Comboios', 'cp.pt'], ['Metro Lisboa', 'metrolisboa.pt'], ['Carris Lisboa', 'carris.pt'], ['Metro do Porto', 'metrodoporto.pt'], ['Rede Expressos (coaches)', 'rede-expressos.pt']],
      day: [['RTP news', 'rtp.pt'], ['IPMA weather', 'ipma.pt'], ['Continente', 'continente.pt'], ['CTT (post)', 'ctt.pt'], ['OLX', 'olx.pt']],
      cit: [['AIMA (migration and asylum agency)', 'aima.gov.pt'], ['ePortugal (services for newcomers)', 'eportugal.gov.pt'], ['Portal das Finanças (tax number, NIF)', 'portaldasfinancas.gov.pt'], ['IRN (nationality and civil registry)', 'irn.justica.gov.pt']] },

    { code: 'BE', flag: '🇧🇪', name: 'Belgium', em: '112 · 101 police',
      sos: [['MijnGezondheid', 'mijngezondheid.be'], ['Sciensano (health)', 'sciensano.be'], ['Crisis Centre', 'crisiscentrum.be'], ['Politie (police)', 'politie.be'], ['Red Cross Flanders', 'rodekruis.be'], ['Croix-Rouge', 'croix-rouge.be']],
      gov: [['Belgium.be', 'belgium.be'], ['MyMinfin (tax)', 'myminfin.be'], ['Social Security', 'socialsecurity.be'], ['Vlaanderen', 'vlaanderen.be'], ['Wallonie', 'wallonie.be'], ['Bruxelles', 'bruxelles.be']],
      go:  [['SNCB (trains)', 'belgiantrain.be'], ['STIB-MIVB Brussels', 'stib-mivb.be'], ['De Lijn', 'delijn.be'], ['FlixBus', 'flixbus.be']],
      day: [['VRT news', 'vrt.be'], ['RTBF news', 'rtbf.be'], ['Royal Meteorological Institute', 'meteo.be'], ['Delhaize', 'delhaize.be'], ['Colruyt', 'colruyt.be'], ['bpost', 'bpost.be'], ['2dehands', '2dehands.be']],
      cit: [['Immigration Office', 'dofi.ibz.be'], ['Belgium.be (moving to Belgium)', 'belgium.be'], ['Federal Public Service Interior', 'ibz.be'], ['Social Security', 'socialsecurity.be']] },

    { code: 'CH', flag: '🇨🇭', name: 'Switzerland', em: '112 · 144 ambulance · 117 police · 118 fire',
      sos: [['Federal Office of Public Health', 'bag.admin.ch'], ['Alertswiss', 'alertswiss.ch'], ['Swiss Red Cross', 'redcross.ch'], ['pharmaSuisse', 'pharmasuisse.org'], ['ch.ch (health)', 'ch.ch']],
      gov: [['ch.ch', 'ch.ch'], ['admin.ch', 'admin.ch'], ['Federal Tax Administration', 'estv.admin.ch'], ['AHV/IV (social insurance)', 'ahv-iv.ch'], ['Swiss Parliament', 'parlament.ch'], ['SwissID', 'swissid.ch']],
      go:  [['SBB', 'sbb.ch'], ['ZVV Zürich', 'zvv.ch'], ['TPG Geneva', 'tpg.ch'], ['Bernmobil', 'bernmobil.ch']],
      day: [['SRF news', 'srf.ch'], ['MeteoSwiss', 'meteoswiss.admin.ch'], ['Migros', 'migros.ch'], ['Coop', 'coop.ch'], ['Swiss Post', 'post.ch'], ['Ricardo', 'ricardo.ch']],
      cit: [['State Secretariat for Migration', 'sem.admin.ch'], ['ch.ch (living in Switzerland)', 'ch.ch'], ['SwissID (digital ID)', 'swissid.ch'], ['Citizenship', 'sem.admin.ch']] },

    { code: 'CZ', flag: '🇨🇿', name: 'Czechia', em: '112 · 155 ambulance · 158 police · 150 fire',
      sos: [['Ministry of Health', 'mzcr.cz'], ['VZP (health insurance)', 'vzp.cz'], ['Policie ČR', 'policie.cz'], ['Czech Red Cross', 'cervenykriz.eu']],
      gov: [['Portál občana (citizen portal)', 'portal.gov.cz'], ['Financial Administration (tax)', 'financnisprava.cz'], ['ČSSZ (social security)', 'cssz.cz'], ['Data box', 'mojedatovaschranka.cz'], ['Úřad práce (jobs)', 'uradprace.cz'], ['Parliament', 'psp.cz']],
      go:  [['České dráhy (trains)', 'cd.cz'], ['IDOS (journey planner)', 'idos.cz'], ['Prague transport', 'dpp.cz'], ['RegioJet', 'regiojet.com'], ['FlixBus', 'flixbus.cz']],
      day: [['ČT24 news', 'ct24.ceskatelevize.cz'], ['ČHMÚ weather', 'chmi.cz'], ['Albert', 'albert.cz'], ['Kaufland', 'kaufland.cz'], ['Česká pošta', 'ceskaposta.cz'], ['Alza', 'alza.cz'], ['Bazoš', 'bazos.cz']],
      cit: [['Ministry of the Interior (visas and residence)', 'mv.gov.cz'], ['Ministry of Foreign Affairs (visas)', 'mzv.gov.cz'], ['Portál občana (digital identity)', 'portal.gov.cz'], ['Foreign police', 'policie.cz']] },

    { code: 'AT', flag: '🇦🇹', name: 'Austria', em: '112 · 144 ambulance · 133 police · 122 fire',
      sos: [['Gesundheit.gv.at', 'gesundheit.gv.at'], ['1450 (health helpline)', '1450.at'], ['Rotes Kreuz', 'roteskreuz.at'], ['Polizei', 'polizei.gv.at'], ['ÖGK (health insurance)', 'gesundheitskasse.at']],
      gov: [['Oesterreich.gv.at', 'oesterreich.gv.at'], ['FinanzOnline (tax)', 'finanzonline.bmf.gv.at'], ['AMS (jobs)', 'ams.at'], ['USP (business)', 'usp.gv.at'], ['Parliament', 'parlament.gv.at']],
      go:  [['ÖBB (trains)', 'oebb.at'], ['Wiener Linien', 'wienerlinien.at'], ['Westbahn', 'westbahn.at'], ['VOR', 'vor.at'], ['FlixBus', 'flixbus.at']],
      day: [['ORF news', 'orf.at'], ['GeoSphere weather', 'geosphere.at'], ['Billa', 'billa.at'], ['Spar', 'spar.at'], ['Österreichische Post', 'post.at'], ['willhaben', 'willhaben.at']],
      cit: [['Migration.gv.at', 'migration.gv.at'], ['Register your address (Meldezettel)', 'oesterreich.gv.at'], ['Ministry of the Interior', 'bmi.gv.at'], ['ID Austria (digital identity)', 'oesterreich.gv.at']] },

    { code: 'DK', flag: '🇩🇰', name: 'Denmark', em: '112 · 114 police (not urgent)',
      sos: [['Sundhed.dk (health)', 'sundhed.dk'], ['Danish Health Authority', 'sundhedsstyrelsen.dk'], ['Politi', 'politi.dk'], ['Røde Kors', 'rodekors.dk'], ['Apoteket', 'apoteket.dk']],
      gov: [['Borger.dk', 'borger.dk'], ['Skat (tax)', 'skat.dk'], ['MitID (one login)', 'mitid.dk'], ['Virk (business)', 'virk.dk'], ['Jobnet (jobs)', 'jobnet.dk'], ['Folketinget', 'ft.dk']],
      go:  [['DSB (trains)', 'dsb.dk'], ['Rejseplanen (journey planner)', 'rejseplanen.dk'], ['Movia', 'moviatrafik.dk'], ['Metro Copenhagen', 'm.dk'], ['FlixBus', 'flixbus.dk']],
      day: [['DR news', 'dr.dk'], ['DMI weather', 'dmi.dk'], ['Netto', 'netto.dk'], ['Føtex', 'foetex.dk'], ['PostNord', 'postnord.dk'], ['DBA', 'dba.dk']],
      cit: [['New to Denmark', 'nyidanmark.dk'], ['Borger.dk (address and CPR number)', 'borger.dk'], ['MitID (digital ID)', 'mitid.dk'], ['Ministry of Immigration and Integration', 'uim.dk']] },

    { code: 'NO', flag: '🇳🇴', name: 'Norway', em: '112 police · 110 fire · 113 ambulance',
      sos: [['Helsenorge (health)', 'helsenorge.no'], ['Norwegian Institute of Public Health', 'fhi.no'], ['Politiet', 'politiet.no'], ['Røde Kors', 'rodekors.no'], ['Apotek 1', 'apotek1.no']],
      gov: [['Norge.no', 'norge.no'], ['Skatteetaten (tax)', 'skatteetaten.no'], ['NAV (work and benefits)', 'nav.no'], ['Altinn', 'altinn.no'], ['BankID', 'bankid.no'], ['Brønnøysund (business)', 'brreg.no'], ['Stortinget', 'stortinget.no']],
      go:  [['Vy (trains)', 'vy.no'], ['Entur (journey planner)', 'entur.no'], ['Ruter Oslo', 'ruter.no'], ['Flytoget', 'flytoget.no'], ['Statens vegvesen (roads)', 'vegvesen.no']],
      day: [['NRK news', 'nrk.no'], ['Yr weather', 'yr.no'], ['REMA 1000', 'rema.no'], ['Kiwi', 'kiwi.no'], ['Posten', 'posten.no'], ['FINN.no', 'finn.no']],
      cit: [['UDI (Directorate of Immigration)', 'udi.no'], ['Skatteetaten (register as a resident, national ID number)', 'skatteetaten.no'], ['Police (residence permit appointments)', 'politiet.no'], ['Norge.no (moving to Norway)', 'norge.no']] },

    { code: 'FI', flag: '🇫🇮', name: 'Finland', em: '112 · 116 117 doctor on call',
      sos: [['Kanta (health records)', 'kanta.fi'], ['THL (health and welfare)', 'thl.fi'], ['Terveyskylä', 'terveyskyla.fi'], ['Poliisi', 'poliisi.fi'], ['Red Cross Finland', 'redcross.fi']],
      gov: [['Suomi.fi', 'suomi.fi'], ['Vero (tax)', 'vero.fi'], ['Kela (social insurance)', 'kela.fi'], ['DVV (population register)', 'dvv.fi'], ['TE services (jobs)', 'te-palvelut.fi'], ['PRH (business)', 'prh.fi'], ['Eduskunta', 'eduskunta.fi']],
      go:  [['VR (trains)', 'vr.fi'], ['HSL Helsinki', 'hsl.fi'], ['Matkahuolto (coaches)', 'matkahuolto.fi'], ['Finavia (airports)', 'finavia.fi']],
      day: [['Yle news', 'yle.fi'], ['Finnish Meteorological Institute', 'ilmatieteenlaitos.fi'], ['K-Ruoka', 'k-ruoka.fi'], ['S-kaupat', 's-kaupat.fi'], ['Posti', 'posti.com'], ['Tori', 'tori.fi']],
      cit: [['Migri (Finnish Immigration Service)', 'migri.fi'], ['DVV (register your address, personal identity code)', 'dvv.fi'], ['InfoFinland (moving to Finland)', 'infofinland.fi'], ['Suomi.fi (digital identification)', 'suomi.fi']] },

    { code: 'GR', flag: '🇬🇷', name: 'Greece', em: '112 · 166 ambulance · 100 police · 199 fire',
      sos: [['Ministry of Health', 'moh.gov.gr'], ['EODY (public health)', 'eody.gov.gr'], ['Civil Protection', 'civilprotection.gov.gr'], ['Hellenic Police', 'astynomia.gr'], ['Hellenic Red Cross', 'redcross.gr']],
      gov: [['gov.gr', 'gov.gr'], ['AADE (tax)', 'aade.gr'], ['e-EFKA (social security)', 'efka.gov.gr'], ['DYPA (jobs)', 'dypa.gov.gr'], ['Business Portal', 'businessportal.gr'], ['Hellenic Parliament', 'hellenicparliament.gr']],
      go:  [['Hellenic Train', 'hellenictrain.gr'], ['OASA Athens', 'oasa.gr'], ['Athens Metro (STASY)', 'stasy.gr'], ['KTEL (coaches)', 'ktel.org'], ['Ferryhopper (ferries)', 'ferryhopper.com']],
      day: [['ERT news', 'ert.gr'], ['Meteo (National Observatory)', 'meteo.gr'], ['Sklavenitis', 'sklavenitis.gr'], ['AB Vassilopoulos', 'ab.gr'], ['ELTA (post)', 'elta.gr'], ['Skroutz', 'skroutz.gr']],
      cit: [['Ministry of Migration and Asylum', 'migration.gov.gr'], ['Ministry of Interior (citizenship)', 'ypes.gr'], ['gov.gr (digital services)', 'gov.gr'], ['AADE (tax number, AFM)', 'aade.gr']] },

    { code: 'CN', flag: '🇨🇳', name: 'China', em: '110 police · 120 ambulance · 119 fire · 122 traffic',
      sos: [['National Health Commission', 'nhc.gov.cn'], ['Ministry of Emergency Management', 'mem.gov.cn'], ['Ministry of Public Security', 'mps.gov.cn'], ['Red Cross Society of China', 'redcross.org.cn']],
      gov: [['Chinese government (English)', 'english.gov.cn'], ['gov.cn', 'gov.cn'], ['State Taxation Administration', 'chinatax.gov.cn'], ['National Immigration Administration', 'nia.gov.cn'], ['National People\'s Congress', 'npc.gov.cn']],
      go:  [['China Railway 12306', '12306.cn'], ['Trip.com', 'trip.com'], ['Baidu Maps', 'map.baidu.com'], ['Amap (Gaode)', 'amap.com'], ['DiDi', 'didiglobal.com']],
      day: [['Xinhua news', 'xinhuanet.com'], ['CCTV', 'cctv.com'], ['China Meteorological Administration', 'cma.gov.cn'], ['Baidu', 'baidu.com'], ['Taobao', 'taobao.com'], ['JD.com', 'jd.com'], ['Alipay', 'alipay.com'], ['Bilibili', 'bilibili.com']],
      cit: [['National Immigration Administration (visas and residence)', 'nia.gov.cn'], ['Ministry of Foreign Affairs', 'mfa.gov.cn'], ['China Online Visa Application', 'cova.mfa.gov.cn'], ['Chinese government (English)', 'english.gov.cn']] },

    { code: 'EU', flag: '🇪🇺', name: 'European Union', em: '112 works in every EU country',
      sos: [['Your Europe (health abroad)', 'europa.eu', 'https://europa.eu/youreurope/'], ['European Centre for Disease Control', 'ecdc.europa.eu'], ['EU Travel', 'travel-europe.europa.eu']],
      gov: [['Europa (EU portal)', 'europa.eu'], ['EUR-Lex (EU law)', 'eur-lex.europa.eu'], ['European Parliament', 'europarl.europa.eu'], ['Eurostat', 'ec.europa.eu', 'https://ec.europa.eu/eurostat'], ['Europass (CV and skills)', 'europass.europa.eu']],
      go:  [['Eurostar', 'eurostar.com'], ['Interrail', 'interrail.eu'], ['Eurail', 'eurail.com'], ['FlixBus', 'flixbus.com'], ['Omio', 'omio.com'], ['The Man in Seat 61', 'seat61.com']],
      day: [['Euronews', 'euronews.com'], ['Erasmus+', 'erasmus-plus.ec.europa.eu'], ['EURES (jobs in Europe)', 'eures.europa.eu']],
      cit: [['Your Europe: living in another EU country', 'europa.eu', 'https://europa.eu/youreurope/'], ['EU citizens\' rights', 'europa.eu', 'https://europa.eu/youreurope/citizens/'], ['EURES (move for work)', 'eures.europa.eu']] }
  ];

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ── my own links (this browser only) ──
  function getMine() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (!Array.isArray(a)) return [];
      return a.filter(function (m) { return m && typeof m.n === 'string' && typeof m.u === 'string' && safeUrl(m.u); });
    } catch (e) { return []; }
  }
  function saveMine(a) {
    try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, MAX_MINE))); return true; } catch (e) { return false; }
  }
  // only real web addresses; "javascript:" and friends are refused
  function safeUrl(u) {
    try {
      var t = String(u).trim();
      if (!/^https?:\/\//i.test(t)) t = 'https://' + t;
      var x = new URL(t);
      if (x.protocol !== 'https:' && x.protocol !== 'http:') return '';
      if (!x.hostname || x.hostname.indexOf('.') < 0) return '';
      return x.href;
    } catch (e) { return ''; }
  }
  function addMine(name, url, code, cat) {
    name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    var href = safeUrl(url);
    if (!name) return { ok: false, error: 'Give the link a name.' };
    if (!href) return { ok: false, error: 'That is not a web address. Try something like example.com' };
    var all = getMine();
    if (all.length >= MAX_MINE) return { ok: false, error: 'You have ' + MAX_MINE + ' links already: remove one first.' };
    for (var i = 0; i < all.length; i++) if (all[i].u === href) return { ok: false, error: 'That link is already in your list.' };
    all.push({ n: name, u: href, c: code || '', k: cat || '' });
    return saveMine(all) ? { ok: true } : { ok: false, error: 'This browser would not save it (private mode?).' };
  }
  function removeMine(href) { saveMine(getMine().filter(function (m) { return m.u !== href; })); }
  function replaceMine(list) {
    var clean = [], seen = {};
    (Array.isArray(list) ? list : []).forEach(function (m) {
      if (!m || typeof m.n !== 'string') return;
      var h = safeUrl(m.u); if (!h || seen[h]) return;
      seen[h] = 1; clean.push({ n: m.n.slice(0, 60), u: h, c: String(m.c || '').slice(0, 2), k: String(m.k || '').slice(0, 3) });
    });
    return saveMine(clean) ? clean.length : -1;
  }


  // ── shared suggestions (Firebase Realtime Database, same project as the popCornCoin wallet) ──
  // Visitors can suggest a link for everyone; it waits in links/suggestions until an admin approves it into
  // links/approved, which every visitor then sees as a ★ link. Rules: popcoin/database.rules.json ("links").
  // If Firebase is not reachable everything still works on this device; only suggesting needs it.
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var community = [];          // approved links from everyone (validated again here, never trusted)
  var fbp = null;              // promise of { db, uid, ts }
  function loadScript(src) {
    return new Promise(function (ok, bad) {
      var t = document.createElement('script'); t.src = src; t.async = true;
      t.onload = ok; t.onerror = function () { bad(new Error('could not load ' + src)); };
      document.head.appendChild(t);
    });
  }
  function fbConfig() {
    if (window.POPCOIN_FIREBASE) return Promise.resolve(window.POPCOIN_FIREBASE);
    return loadScript(HUB + 'popcoin/config.js').then(function () { return window.POPCOIN_FIREBASE || null; });
  }
  function fb() {
    if (fbp) return fbp;
    fbp = fbConfig().then(function (cfg) {
      if (!cfg || !cfg.apiKey || !cfg.databaseURL) throw new Error('Shared suggestions are not switched on yet.');
      if (window.firebase && firebase.database && firebase.auth) return cfg;
      return loadScript(SDK + 'firebase-app-compat.js')
        .then(function () { return loadScript(SDK + 'firebase-auth-compat.js'); })
        .then(function () { return loadScript(SDK + 'firebase-database-compat.js'); })
        .then(function () { return cfg; });
    }).then(function (cfg) {
      var app = firebase.apps.filter(function (a) { return a.name === 'rvlinks'; })[0] || firebase.initializeApp(cfg, 'rvlinks');
      var auth = app.auth(), db = app.database();
      return new Promise(function (ok, bad) {
        var off = auth.onAuthStateChanged(function (u) {
          off();
          if (u) ok(u); else auth.signInAnonymously().then(function (c) { ok(c.user); }, bad);
        }, bad);
      }).then(function (u) { return { db: db, uid: u.uid, ts: firebase.database.ServerValue.TIMESTAMP }; });
    });
    fbp.catch(function () { fbp = null; }); // try again next time
    return fbp;
  }
  var CAT_KEYS = CATS.map(function (c) { return c[0]; });
  function cleanRecord(v) {
    if (!v || typeof v.n !== 'string') return null;
    var h = safeUrl(v.u); if (!h) return null;
    var c = String(v.c || ''), k = String(v.k || '');
    if (!country(c) || CAT_KEYS.indexOf(k) < 0) return null;
    return { n: v.n.replace(/\s+/g, ' ').trim().slice(0, 60), u: h, c: c, k: k };
  }
  // fetch the approved links; calls back again when they arrive (so lists can redraw)
  function loadCommunity() {
    return fb().then(function (f) { return f.db.ref('links/approved').limitToLast(300).once('value'); }).then(function (snap) {
      var out = [], seen = {};
      snap.forEach(function (ch) { var r = cleanRecord(ch.val()); if (r && !seen[r.u]) { seen[r.u] = 1; out.push(r); } });
      community = out; return out.length;
    }).catch(function () { return 0; });
  }
  function suggest(name, url, code, cat) {
    var r = cleanRecord({ n: name, u: url, c: code, k: cat });
    if (!r) return Promise.reject(new Error('Pick a country and a section first.'));
    return fb().then(function (f) {
      var id = f.db.ref('links/suggestions/' + f.uid).push().key, upd = {};
      upd['links/suggestions/' + f.uid + '/' + id] = { n: r.n, u: r.u, c: r.c, k: r.k, at: f.ts };
      upd['links/last/' + f.uid] = f.ts;
      return f.db.ref().update(upd);
    });
  }
  // admin side: who am I, what is waiting, approve, reject
  function adminState() {
    return fb().then(function (f) {
      return f.db.ref('links/admins/' + f.uid).once('value').then(function (s) { return { uid: f.uid, admin: s.val() === true }; });
    });
  }
  function pending() {
    return fb().then(function (f) { return f.db.ref('links/suggestions').once('value'); }).then(function (snap) {
      var out = [];
      snap.forEach(function (u) { u.forEach(function (ch) { var r = cleanRecord(ch.val()); if (r) { r.uid = u.key; r.id = ch.key; out.push(r); } }); });
      return out;
    });
  }
  function approve(rec) {
    return fb().then(function (f) {
      var upd = {};
      upd['links/approved/' + rec.id] = { n: rec.n, u: rec.u, c: rec.c, k: rec.k, by: f.uid, at: f.ts };
      upd['links/suggestions/' + rec.uid + '/' + rec.id] = null;
      return f.db.ref().update(upd);
    });
  }
  function reject(rec) { return fb().then(function (f) { return f.db.ref('links/suggestions/' + rec.uid + '/' + rec.id).remove(); }); }
  function unapprove(id) { return fb().then(function (f) { return f.db.ref('links/approved/' + id).remove(); }); }

  // ── building blocks ──
  var openLink = function (href) { window.open(href, '_blank', 'noopener'); };

  // one link: favicon + name
  function chip(name, dom, href, opts) {
    var b = el('button', 'rvl-chip'); b.type = 'button';
    b.title = name; b.setAttribute('aria-label', name + ' (opens in a new tab)');
    var ico = el('span', 'rvl-fav');
    var img = document.createElement('img');
    img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
    img.src = 'https://www.google.com/s2/favicons?sz=64&domain=' + encodeURIComponent(dom);
    img.addEventListener('error', function () { img.remove(); ico.textContent = name.charAt(0); });
    ico.appendChild(img);
    b.appendChild(ico); b.appendChild(el('span', 'rvl-nm', name));
    var go = (opts && opts.open) || openLink;
    b.addEventListener('click', function () { if (opts && opts.done) opts.done(); go(href); });
    return b;
  }
  function itemChip(it, opts) { return chip(it[0], it[1], it[2] || ('https://' + it[1] + '/'), opts); }

  function section(cat, items, opts) {
    var wrap = el('div', 'rvl-cat');
    wrap.appendChild(el('div', 'rvl-sec', cat[1] + ' ' + cat[2]));
    var grid = el('div', 'rvl-grid');
    items.forEach(function (it) { grid.appendChild(itemChip(it, opts)); });
    wrap.appendChild(grid);
    return wrap;
  }

  function country(code) {
    for (var i = 0; i < COUNTRIES.length; i++) if (COUNTRIES[i].code === code) return COUNTRIES[i];
    return null;
  }

  // everything for one country, into any element
  function fillCountry(container, code, opts) {
    var c = country(code); if (!c) return false;
    ensureStyle();
    var em = el('div', 'rvl-em', '🚨 ' + c.em);
    container.appendChild(em);
    CATS.forEach(function (cat) {
      var items = c[cat[0]];
      var mine = extras(code, cat[0]);
      if (items && items.length || mine.length) container.appendChild(section(cat, (items || []).concat(mine), opts));
    });
    return true;
  }

  // the visitor's own links and the community's approved links for one country section
  function extras(code, cat) {
    var a = getMine().filter(function (m) { return m.c === code && m.k === cat; }).map(function (m) { return [m.n, hostOf(m.u), m.u]; });
    var seen = {}; a.forEach(function (i) { seen[i[2]] = 1; });
    community.forEach(function (m) { if (m.c === code && m.k === cat && !seen[m.u]) { seen[m.u] = 1; a.push(['★ ' + m.n, hostOf(m.u), m.u]); } });
    return a;
  }
  function hostOf(u) { try { return new URL(u).hostname; } catch (e) { return ''; } }

  // only the "register as a citizen / resident" links of one country: they go straight to the official sites
  function fillCitizen(container, code, opts) {
    var c = country(code); if (!c) return false;
    ensureStyle();
    var grid = el('div', 'rvl-grid');
    (c.cit || []).concat(extras(code, 'cit')).forEach(function (it) { grid.appendChild(itemChip(it, opts)); });
    container.appendChild(grid);
    return true;
  }

  // the visitor's own links that are not filed under a country section
  function fillMine(container, opts) {
    ensureStyle();
    var mine = getMine().filter(function (m) { return !m.c || !m.k; });
    if (!mine.length) { container.appendChild(el('div', 'rvl-empty', 'No links of your own yet. Use + ADD MY LINK.')); return 0; }
    var grid = el('div', 'rvl-grid');
    mine.forEach(function (m) { grid.appendChild(chip(m.n, hostOf(m.u), m.u, opts)); });
    container.appendChild(grid);
    return mine.length;
  }

  // ── styles (one sheet, used by the menu and by the page) ──
  var styled = false;
  function ensureStyle() {
    if (styled) return; styled = true;
    var st = document.createElement('style');
    st.id = 'rvl-style';
    st.textContent = [
      '.rvl-em{margin:4px 4px 6px;padding:6px 8px;border:1px solid #5a1d1d;background:#1a0b0b;color:#ffb4b4;border-radius:8px;font:11px/1.35 ui-monospace,monospace}',
      '.rvl-sec{padding:6px 6px 0;color:#7fb88c;font:11px ui-monospace,monospace;letter-spacing:.5px}',
      '.rvl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:5px;padding:5px 4px 8px}',
      '.rvl-chip{display:flex;align-items:center;gap:7px;min-width:0;min-height:38px;padding:4px 7px;background:#101417;border:1px solid #1f3a26;',
      'border-radius:9px;color:#cfe;font:11px ui-monospace,monospace;text-align:left;cursor:pointer}',
      '.rvl-chip:hover,.rvl-chip:focus-visible{background:#052;border-color:#00ff41;outline:none;color:#fff}',
      '.rvl-fav{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;flex:none;border-radius:5px;background:#0b0d0e;color:#9ab;font-weight:900;font-size:12px}',
      '.rvl-fav img{width:20px;height:20px;border-radius:4px;object-fit:contain;pointer-events:none}',
      '.rvl-nm{flex:1;min-width:0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.2;overflow-wrap:anywhere}',
      '.rvl-form{display:flex;flex-direction:column;gap:6px;padding:6px 4px 8px}',
      '.rvl-in{width:100%;min-height:36px;padding:6px 8px;background:#0b0d0e;color:#cfe;border:1px solid #1f3a26;border-radius:8px;font:12px ui-monospace,monospace}',
      '.rvl-in:focus{outline:none;border-color:#00ff41}.rvl-in:disabled{opacity:.45}',
      '.rvl-btn{min-height:38px;padding:6px 12px;background:#052;color:#00ff41;border:1px solid #00ff41;border-radius:8px;font:700 12px ui-monospace,monospace;cursor:pointer}',
      '.rvl-msg{min-height:16px;font:11px ui-monospace,monospace;color:#9ab}.rvl-msg.ok{color:#00ff41}.rvl-msg.bad{color:#ff8a8a}',
      '.rvl-chk{display:flex;gap:6px;align-items:flex-start;font:11px/1.35 ui-monospace,monospace;color:#9ab}.rvl-chk input{margin-top:2px}',
      '.rvl-empty{padding:8px 10px;color:#789;font:11px ui-monospace,monospace}',
      '@media (pointer:coarse){.rvl-chip{min-height:46px}.rvl-grid{gap:8px}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  // the "+ add my link" form (page and menu)
  function addForm(onAdded) {
    ensureStyle();
    var form = el('form', 'rvl-form');
    form.appendChild(el('div', 'rvl-sec', '➕ Add my link — saved in this browser only'));
    var nm = el('input', 'rvl-in'); nm.placeholder = 'Name, for example My bank'; nm.maxLength = 60; nm.setAttribute('aria-label', 'Name');
    var ad = el('input', 'rvl-in'); ad.placeholder = 'Address, for example example.com'; ad.setAttribute('aria-label', 'Web address'); ad.inputMode = 'url'; ad.autocapitalize = 'none';
    var cs = el('select', 'rvl-in'); cs.setAttribute('aria-label', 'Country');
    var o0 = el('option', '', 'My own list (no country)'); o0.value = ''; cs.appendChild(o0);
    COUNTRIES.forEach(function (c) { var o = el('option', '', c.flag + ' ' + c.name); o.value = c.code; cs.appendChild(o); });
    var ks = el('select', 'rvl-in'); ks.setAttribute('aria-label', 'Section');
    CATS.forEach(function (k) { var o = el('option', '', k[1] + ' ' + k[2]); o.value = k[0]; ks.appendChild(o); });
    var sg = el('label', 'rvl-chk'), sgBox = el('input'); sgBox.type = 'checkbox';
    sg.appendChild(sgBox); sg.appendChild(document.createTextNode(' Also suggest it for everyone (needs a country; the site owner approves it)'));
    function sync() { ks.disabled = !cs.value; sgBox.disabled = !cs.value; if (!cs.value) sgBox.checked = false; }
    cs.addEventListener('change', sync); sync();
    var go = el('button', 'rvl-btn', 'Add'); go.type = 'submit';
    var msg = el('div', 'rvl-msg'); msg.setAttribute('role', 'status');
    [nm, ad, cs, ks, sg, go, msg].forEach(function (n) { form.appendChild(n); });
    form.addEventListener('click', function (e) { e.stopPropagation(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var r = addMine(nm.value, ad.value, cs.value, cs.value ? ks.value : '');
      msg.textContent = r.ok ? '✔ Added.' : r.error;
      msg.className = 'rvl-msg ' + (r.ok ? 'ok' : 'bad');
      if (r.ok) {
        var wantShare = sgBox.checked, sn = nm.value, su = ad.value, sc = cs.value, sk = ks.value;
        nm.value = ''; ad.value = ''; if (onAdded) onAdded();
        if (wantShare) {
          msg.textContent = '✔ Added. Sending your suggestion…';
          suggest(sn, su, sc, sk).then(function () { msg.textContent = '✔ Added, and suggested for everyone. Thank you!'; sgBox.checked = false; },
            function (err) { msg.textContent = '✔ Added here. Could not send the suggestion: ' + (err && err.message || 'try again later'); msg.className = 'rvl-msg bad'; });
        }
      }
    });
    return form;
  }

  // ── the full page ──
  function mountPage(root) {
    ensureStyle();
    root.textContent = '';
    var searchBox = el('div', 'lp-bar');
    var q = el('input', 'lp-in'); q.type = 'search'; q.placeholder = 'Search all links…'; q.setAttribute('aria-label', 'Search all links');
    var openAll = el('button', 'lp-btn', 'Open all'); openAll.type = 'button';
    var closeAll = el('button', 'lp-btn', 'Close all'); closeAll.type = 'button';
    searchBox.appendChild(q); searchBox.appendChild(openAll); searchBox.appendChild(closeAll);
    root.appendChild(searchBox);

    // add form (the same form is used inside the top-left menu)
    var form = addForm(function () { renderMine(); renderList(); });
    form.id = 'add'; form.classList.add('lp-box');
    root.appendChild(form);

    // 🪪 register as a citizen: every country's official sites in one place
    var cit = el('details', 'lp-country lp-cit'); cit.id = 'citizen';
    cit.appendChild(el('summary', '', '🪪 Register as a citizen or resident'));
    cit.appendChild(el('p', 'lp-sub', 'These open the official government sites of each country. Rules differ, change often, and each town hall has its own page for registering an address, so always follow the official instructions.'));
    var citBody = el('div'); cit.appendChild(citBody);
    root.appendChild(cit);
    function renderCit() {
      citBody.textContent = '';
      COUNTRIES.forEach(function (c) {
        citBody.appendChild(el('div', 'rvl-sec', c.flag + ' ' + c.name));
        fillCitizen(citBody, c.code);
      });
    }
    renderCit();
    if (location.hash === '#citizen') cit.open = true;

    var adminWrap = el('section', 'lp-box'); adminWrap.style.display = 'none'; adminWrap.id = 'admin';
    root.appendChild(adminWrap);
    function renderAdmin() {
      if (location.hash !== '#admin') return;
      adminWrap.style.display = ''; adminWrap.textContent = '';
      adminWrap.appendChild(el('h2', '', '🛡️ Suggestions waiting for approval'));
      var info = el('p', 'lp-sub', 'Checking…'); adminWrap.appendChild(info);
      adminState().then(function (st) {
        if (!st.admin) { info.textContent = 'You are not an admin on this device. Your ID is ' + st.uid + '. To become one: in the Firebase console add links/admins/' + st.uid + ' = true.'; return; }
        return pending().then(function (list) {
          info.textContent = list.length ? list.length + ' waiting.' : 'Nothing waiting.';
          list.forEach(function (rec) {
            var row = el('div', 'lp-mine');
            var cn = country(rec.c), ck = CATS.filter(function (k) { return k[0] === rec.k; })[0];
            row.appendChild(el('div', 'lp-sub', (cn ? cn.flag + ' ' + cn.name : rec.c) + ' · ' + (ck ? ck[1] + ' ' + ck[2] : rec.k)));
            row.appendChild(chip(rec.n, hostOf(rec.u), rec.u));
            row.appendChild(el('div', 'lp-sub', rec.u));
            var ok = el('button', 'lp-btn lp-gold', 'Approve'); ok.type = 'button';
            var no = el('button', 'lp-btn', 'Reject'); no.type = 'button';
            ok.addEventListener('click', function () { ok.disabled = no.disabled = true; approve(rec).then(function () { row.remove(); loadCommunity().then(renderList); }, function (e) { info.textContent = 'Could not approve: ' + e.message; ok.disabled = no.disabled = false; }); });
            no.addEventListener('click', function () { ok.disabled = no.disabled = true; reject(rec).then(function () { row.remove(); }, function (e) { info.textContent = 'Could not reject: ' + e.message; ok.disabled = no.disabled = false; }); });
            row.appendChild(ok); row.appendChild(no); adminWrap.appendChild(row);
          });
          // approved list, so a wrong one can be taken down
          return fb().then(function (f) { return f.db.ref('links/approved').once('value'); }).then(function (snap) {
            var h = el('h2', '', '★ Approved (' + snap.numChildren() + ')'); adminWrap.appendChild(h);
            snap.forEach(function (ch) {
              var r = cleanRecord(ch.val()); if (!r) return;
              var row = el('div', 'lp-mine'); row.appendChild(chip(r.n, hostOf(r.u), r.u));
              var rm = el('button', 'lp-btn', 'Remove'); rm.type = 'button';
              rm.addEventListener('click', function () { rm.disabled = true; unapprove(ch.key).then(function () { row.remove(); loadCommunity().then(renderList); }); });
              row.appendChild(rm); adminWrap.appendChild(row);
            });
          });
        });
      }).catch(function (e) { info.textContent = 'Could not reach the shared database: ' + (e && e.message || e); });
    }

    var mineWrap = el('section', 'lp-box'); mineWrap.id = 'mine';
    root.appendChild(mineWrap);
    var list = el('div', 'lp-list'); root.appendChild(list);
    var none = el('p', 'lp-sub', 'No links match.'); none.style.display = 'none'; root.appendChild(none);

    function renderMine() {
      mineWrap.textContent = '';
      var all = getMine();
      mineWrap.appendChild(el('h2', '', '⭐ My links (' + all.length + ')'));
      if (!all.length) { mineWrap.appendChild(el('p', 'lp-sub', 'Nothing yet. Add one above.')); }
      var grid = el('div', 'rvl-grid');
      all.forEach(function (m) {
        var cell = el('div', 'lp-mine');
        cell.appendChild(chip(m.n, hostOf(m.u), m.u));
        var x = el('button', 'lp-x', '✕'); x.type = 'button'; x.title = 'Remove ' + m.n; x.setAttribute('aria-label', 'Remove ' + m.n);
        x.addEventListener('click', function () { removeMine(m.u); renderMine(); renderList(); });
        cell.appendChild(x); grid.appendChild(cell);
      });
      mineWrap.appendChild(grid);
      // backup: copy / load
      var det = el('details', 'lp-det'); det.appendChild(el('summary', '', 'Copy or load my list'));
      var ta = el('textarea', 'lp-in lp-ta'); ta.setAttribute('aria-label', 'My links as text'); ta.value = all.length ? JSON.stringify(all, null, 1) : '';
      var cp = el('button', 'lp-btn', 'Select all'); cp.type = 'button';
      cp.addEventListener('click', function () { ta.focus(); ta.select(); try { document.execCommand('copy'); } catch (e) {} });
      var ld = el('button', 'lp-btn', 'Load from the box'); ld.type = 'button';
      var lm = el('span', 'lp-msg');
      ld.addEventListener('click', function () {
        var parsed; try { parsed = JSON.parse(ta.value || '[]'); } catch (e) { lm.textContent = 'That is not a saved list.'; return; }
        var n = replaceMine(parsed);
        lm.textContent = n < 0 ? 'This browser would not save it.' : n + ' links loaded.';
        if (n >= 0) { renderMine(); renderList(); }
      });
      det.appendChild(ta); det.appendChild(cp); det.appendChild(ld); det.appendChild(lm);
      mineWrap.appendChild(det);
    }

    var home = (function () {
      var m = ((navigator.languages && navigator.languages[0]) || navigator.language || '').match(/[-_]([A-Za-z]{2})$/);
      return m ? m[1].toUpperCase() : '';
    })();
    var wanted = (location.hash || '').replace('#', '').toUpperCase();
    var openSet = {}; // remembers which countries are open while the list is redrawn

    function renderList() {
      var term = q.value.trim().toLowerCase();
      list.textContent = '';
      var shown = 0;
      COUNTRIES.forEach(function (c) {
        var d = el('details', 'lp-country'); d.dataset.code = c.code;
        var sm = el('summary', '', c.flag + ' ' + c.name);
        d.appendChild(sm);
        d.appendChild(el('div', 'rvl-em', '🚨 ' + c.em));
        var hits = 0;
        CATS.forEach(function (cat) {
          var items = (c[cat[0]] || []).concat(extras(c.code, cat[0]));
          if (term) items = items.filter(function (it) { return (it[0] + ' ' + it[1]).toLowerCase().indexOf(term) >= 0; });
          if (!items.length) return;
          hits += items.length;
          d.appendChild(section(cat, items));
        });
        var nameHit = term && (c.name + ' ' + c.code).toLowerCase().indexOf(term) >= 0;
        if (term && !hits && !nameHit) return;
        if (term) d.open = true;
        else d.open = !!openSet[c.code] || c.code === wanted || (!Object.keys(openSet).length && !wanted && c.code === home);
        d.addEventListener('toggle', function () { if (!term) openSet[c.code] = d.open; });
        list.appendChild(d); shown++;
      });
      none.style.display = shown ? 'none' : '';
    }
    q.addEventListener('input', renderList);
    openAll.addEventListener('click', function () { COUNTRIES.forEach(function (c) { openSet[c.code] = true; }); wanted = ''; renderList(); });
    closeAll.addEventListener('click', function () { openSet = {}; wanted = '-'; renderList(); });
    renderMine(); renderList(); renderAdmin();
    loadCommunity().then(function (n) { if (n) { renderList(); renderCit(); } });
    if (location.hash === '#add') setTimeout(function () { var f = form.querySelector('input'); if (f) f.focus(); }, 50);
  }

  window.rvLinks = {
    version: VERSION, countries: COUNTRIES, cats: CATS,
    fillCountry: fillCountry, fillCitizen: fillCitizen, loadCommunity: loadCommunity, suggest: suggest, approve: approve, reject: reject, pending: pending, adminState: adminState, fillMine: fillMine, mountPage: mountPage, ensureStyle: ensureStyle,
    getMine: getMine, addMine: addMine, addForm: addForm, removeMine: removeMine, replaceMine: replaceMine, safeUrl: safeUrl
  };
})();
