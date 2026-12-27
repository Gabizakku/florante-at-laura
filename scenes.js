/* Florante at Laura, Kabanata 26-30. Story, cast and games. Page ids follow the client's STORYLINE.pdf.
 * Cast entry: [character, x (0-1 across the free space), height in stage px, 'f' = mirror] */
window.FL = {
  chapters: {
    26: { start: 3,  end: 8,  sub: ['PAGTATAKSIL NI ADOLFO'], thumb: 'th26' },
    27: { start: 9,  end: 10, sub: ['PAGSASALAYSAY NI ALADIN'], thumb: 'th27' },
    28: { start: 11, end: 14, sub: ['PAGSASALAYSAY NI FLERIDA'], thumb: 'th28' },
    29: { start: 15, end: 22, sub: ['PAGLILIGTAS NI FLERIDA', 'KAY LAURA'], thumb: 'th29' },
    30: { start: 23, end: 26, sub: ['PAGWAWAKAS'], thumb: 'th30' },
    31: { start: 27, end: 35, sub: [], thumb: 'th31', title: 'HULING PAGSUBOK' }
  },
  names: { florante: 'Florante', laura: 'Laura', adolfo: 'Adolfo', aladin: 'Aladin', flerida: 'Flerida', menandro: 'Menandro', kawal: 'Kawal' },
  scenes: {
    3: { ch: 26, bg: 'gate', beats: [
      { t: 'Binihag ng mga Moro sina Haring Linceo at Duke Briseo, pero nabawi naman sila ni Florante sa kamay ng mga taga-Persya.', cast: [['king', .2, 490], ['duke', .54, 500], ['florante', .87, 560]] },
      { t: 'Pinalaya na rin ni Florante si Adolfo, ngunit hindi ito natuwa at mas lalo pang nainggit kay Florante dahil siya na naman ang mas angat.', cast: [['adolfo', .25, 580], ['florante', .75, 560]] } ] },
    4: { ch: 26, bg: 'gate', who: 'adolfo', t: 'Palagi na lang si Florante ang bida. Hindi ito maaari!' },
    5: { ch: 26, bg: 'dungeon', beats: [
      { t: 'Nasakop ulit ang Albanya, pero nabawi naman ulit, pati na rin ang pakikipagdigmaan nila sa Etolya.', bg: 'gate', cast: [['florante', .5, 580]] },
      { t: 'Nagbigay ng utos si Haring Linceo kay Florante na bumalik sa Albanya at ipahawak muna kay Menandro ang pamumuno sa Etolya.', bg: 'gate', cast: [['king', .28, 500], ['menandro', .78, 570]] },
      { t: 'Pagkabalik ni Florante sa Albanya ay laking gulat niya nang hulihin siya ng mga kawal at itapon sa kulungan.', cast: [['florante', .34, 570], ['kawal', .76, 580]] } ] },
    6: { ch: 26, bg: 'dungeon', who: 'florante', by: 'kawal', t: 'Bakit niyo ako hinuhuli?! Nasaan sina Haring Linceo at Duke Briseo?' },
    7: { ch: 26, bg: 'dungeon', who: 'kawal', by: 'florante', side: 'r', t: 'Patay na sila. Si Adolfo ang may utos ng lahat!' },
    8: { ch: 26, bg: 'cell', game: 'memory', id: 'mem8', max: 20 },
    9: { ch: 27, bg: 'tree', beats: [
      { t: 'Tumagal ng 18 araw si Florante sa kulungan, at dinala siya sa kagubatan at tinali sa puno. Dumaan pa ang 2 araw bago siya magising at bumungad sa kanya si Aladin.', cast: [['aladin', .28, 590], ['florante_sad', .74, 330]] },
      { t: 'Ikinuwento ni Aladin ang kanyang nasapit sa kanyang ama na si Sultan Ali-Adab.', cast: [['aladin', .28, 590], ['florante_sad', .74, 330]] },
      { t: 'Isinalaysay niya na papupugutan siya mismo ng kanyang sariling ama, at gusto nitong pakasalan ang kanyang minamahal na si Flerida.', cast: [['aladin', .22, 590], ['sultan', .72, 590]] } ] },
    10: { ch: 27, bg: 'tree', who: 'aladin', t: 'Sarili kong ama ang nagtaksil sa akin. Pinapapugutan niya ako ng ulo dahil gusto niyang pakasalan ang mahal kong si Flerida.' },
    11: { ch: 28, bg: 'throne', beats: [
      { t: 'Sa salaysay naman ni Flerida ay nagmakaawa siya kay Sultan Ali-Adab na huwag patayin si Aladin, ngunit ang kapalit ay kailangang pakasalan ni Flerida si Sultan Ali-Adab.', cast: [['flerida_kneel', .2, 370], ['sultan', .7, 600]] } ] },
    12: { ch: 28, bg: 'throne', who: 'flerida', by: 'sultan', t: 'Nakikiusap ako, Sultan, huwag niyong patayin si Aladin! Papayag akong magpakasal sa inyo, huwag niyo lang siyang saktan.' },
    13: { ch: 28, bg: 'hall', beats: [
      { t: 'Isang araw bago ang gaganaping kasal ay tumakas si Flerida, suot-suot ang pangkawal na kasuotan para makatakas sa palasyo at hanapin ang kanyang pinakamamahal na si Aladin.', cast: [['flerida_knight', .52, 610]] } ] },
    14: { ch: 28, bg: 'tree', game: 'sequence', id: 'seq14', max: 10 },
    15: { ch: 29, bg: 'forest', beats: [
      { t: 'Pinaniwala ni Adolfo ang mga tao na si Haring Linceo ang nagtatago ng mga pagkain at trigo, kaya napagdesisyunan nilang patayin ang Hari.', cast: [['villager', .16, 540], ['adolfo', .47, 570], ['king', .82, 480]] },
      { t: 'Ngunit si Adolfo pala ang may pakana ng lahat dahil gusto niyang maging Hari at pakasalan si Laura.', cast: [['adolfo', .27, 590], ['laura', .74, 560]] } ] },
    16: { ch: 29, bg: 'forest', beats: [
      { t: 'Nang malaman ni Laura ang katotohanan ay nagkunwari siyang pumayag na magpakasal kay Adolfo, dahilan para makapagpadala siya ng sulat kay Florante tungkol sa nangyari sa lugar nila.', cast: [['adolfo', .25, 590], ['laura', .74, 560]] },
      { t: 'Ngunit naharang ang sulat na dapat ay makakarating kay Florante, at pinalitan ito ng pekeng sulat na may utos na bumalik si Florante sa Albanya nang mag-isa at ipalaan kay Menandro ang Etolya.', cast: [['adolfo', .25, 590], ['florante', .76, 570]] },
      { t: 'Naipadala pa rin ang sulat ni Laura, ngunit ang nakatanggap nito ay si Menandro, kaya dali-dali silang bumalik sa Albanya kasama ang mga kawal upang iligtas sa patibong si Florante.', bg: 'gate', cast: [['menandro', .3, 580], ['knight_red', .75, 590]] },
      { t: 'Pagkarating ng grupo ng mga kawal ni Menandro ay tumakas si Adolfo dala si Laura, dahil may masama nga siyang balak dito.', cast: [['laura', .3, 560], ['adolfo', .7, 590]] },
      { t: 'Ayon naman kay Flerida, habang siya ay nasa kagubatan ay may narinig siyang boses ng babaeng nanganganib, kaya dali-dali niya itong pinuntahan.', cast: [['flerida', .52, 600]] } ] },
    17: { ch: 29, bg: 'forest', game: 'choice', id: 'q17', max: 10, q: 'Sino ang may tunay na pakana sa pag-ubos ng pagkain at trigo sa lugar ng Albanya?', o: ['Haring Linceo', 'Adolfo'], a: 1, why: 'Si Adolfo ang may pakana ng lahat.' },
    18: { ch: 29, bg: 'forest', game: 'choice', id: 'q18', max: 10, q: 'Sino ang nakatanggap ng liham na isinulat ni Laura para kay Florante tungkol sa nangyayari sa Albanya?', o: ['Aladin', 'Menandro'], a: 1, why: 'Si Menandro ang nakatanggap ng sulat ni Laura.' },
    19: { ch: 29, bg: 'forest', who: 'laura', by: 'adolfo', t: 'Tulong! Pakawalan mo ako, Adolfo!' },
    20: { ch: 29, bg: 'forest', beats: [
      { t: 'Doon niya napatay si Adolfo gamit ang pana para maligtas si Laura.', cast: [['flerida', .28, 600], ['laura', .76, 560]] },
      { t: 'Matapos maisalaysay ng dalawa ang kanilang kuwento ay doon na dumating sina Florante at Aladin. Laking tuwa nila nang makita ang isa’t isa.', cast: [['aladin', .15, 545], ['flerida', .4, 530], ['laura', .65, 515], ['florante', .88, 525]] } ] },
    21: { ch: 29, bg: 'forest', who: 'florante', by: 'laura', side: 'r', t: 'Laura!' },
    22: { ch: 29, bg: 'forest', who: 'laura', by: 'florante', t: 'Florante, ligtas ka!' },
    23: { ch: 30, bg: 'glade', beats: [
      { t: 'Pagkadating ni Menandro ay laking tuwa niya nang makita si Florante, at nagdiwang silang lahat dahil na rin siyempre sa pagkapanalo nila sa Etolya.', cast: [['menandro', .3, 590], ['florante', .74, 580]] } ] },
    24: { ch: 30, bg: 'glade', who: 'menandro', by: 'florante', t: 'Florante! Salamat at ligtas ka!' },
    25: { ch: 30, bg: 'church', beats: [
      { t: 'Pagkatapos ay nagpabinyag sina Aladin at Flerida sa Simbahan bilang mga Kristiyano.', cast: [['flerida', .6, 470], ['aladin', .87, 480]] },
      { t: 'Nang malaman na nasawi ang kanyang ama na si Sultan Ali-Adab ay umalis na sila sa Albanya upang bumalik sa Persya, para na rin mamuno sa mga tao roon.', cast: [['flerida', .6, 470], ['aladin', .87, 480]] },
      { t: 'Sa Albanya naman ay bumalik ang kaayusan ng kaharian dahil sa pamumuno nina Haring Florante at Reyna Laura.', bg: 'castle', cast: [['laura', .34, 560], ['florante', .7, 580]] } ] },
    26: { ch: 30, bg: 'castle', who: 'florante', pair: 'laura', name: 'Florante at Laura', t: 'Nawa’y maghari ang kapayapaan sa ating kaharian!' },
    27: { ch: 31, bg: 'castle', game: 'who', id: 'q27', max: 10, fig: 'menandro', o: ['Aladin', 'Adolfo', 'Menandro'], a: 2, why: 'Si Menandro, ang matapat na kaibigan ni Florante.' },
    28: { ch: 31, bg: 'castle', game: 'who', id: 'q28', max: 10, fig: 'florante', o: ['Laura', 'Florante', 'Flerida'], a: 1, why: 'Si Florante, ang bayani ng Albanya.' },
    29: { ch: 31, bg: 'castle', game: 'who', id: 'q29', max: 10, fig: 'flerida', o: ['Sultan Ali-Adab', 'Flerida', 'Laura'], a: 1, why: 'Si Flerida, na nagligtas kay Laura gamit ang pana.' },
    30: { ch: 31, bg: 'castle', game: 'who', id: 'q30', max: 10, fig: 'laura', o: ['Laura', 'Menandro', 'Aladin'], a: 0, why: 'Si Laura, ang iniibig ni Florante.' },
    31: { ch: 31, bg: 'castle', game: 'choice', id: 'q31', max: 10, q: 'Bukod sa pagkapanalo ni Florante sa kamay ng mga taga-Persya, anong lugar pa ang kanyang matagumpay na nasakop?', o: ['Lireo', 'Etolya', 'Albanya'], a: 1, why: 'Nasakop din ni Florante ang Etolya.' },
    32: { ch: 31, bg: 'castle', game: 'choice', id: 'q32', max: 10, q: 'Ano ang naging desisyon ni Sultan Ali-Adab sa hatol kay Aladin matapos magmakaawa ni Flerida sa kanya?', o: ['Palayain ngunit gawing alipin sa kanilang lugar', 'Tuluyang patayin dahil wala siyang awa', 'Magpakasal si Flerida kapalit ng paglaya ni Aladin'], a: 2, why: 'Kapalit ng paglaya ni Aladin ang pagpapakasal ni Flerida sa Sultan.' },
    33: { ch: 31, bg: 'castle', game: 'word', id: 'w33', max: 10, word: 'KALAYAAN', show: '_AL___AN', extra: 'EGIO' },
    34: { ch: 31, bg: 'castle', game: 'word', id: 'w34', max: 10, word: 'KATAPANGAN', show: 'K___PA_G_N', extra: 'IOU' },
    35: { ch: 31, bg: 'castle', game: 'word', id: 'w35', max: 10, word: 'TAKSIL', show: '__KS_L', extra: 'EONUG' }
  },
  /* the client's four memory pairs */
  memory: [['florante', 'Florante'], ['adolfo', 'Adolfo'], ['guard', 'Kawal'], ['laura', 'Laura']],
  /* the five places in the order the story visits them: p3, p5, p9, p11, p13 */
  sequence: [['seq_3', 'Tarangkahan ng Albanya'], ['seq_4', 'Kulungan'], ['seq_2', 'Kagubatan'], ['seq_5', 'Trono ng Sultan'], ['seq_1', 'Bulwagan ng palasyo']],
  labels: [['mem8', 'Hanapin ang Kapares'], ['seq14', 'Ayusin ang Kuwento'], ['q17', 'Kabanata 29, Tanong 1'], ['q18', 'Kabanata 29, Tanong 2'], ['q27', 'Sino Ito? 1'], ['q28', 'Sino Ito? 2'], ['q29', 'Sino Ito? 3'], ['q30', 'Sino Ito? 4'], ['q31', 'Huling Tanong 1'], ['q32', 'Huling Tanong 2'], ['w33', 'Buuin ang Salita 1'], ['w34', 'Buuin ang Salita 2'], ['w35', 'Buuin ang Salita 3']],
  answers: { mem8: 'Florante, Adolfo, Kawal, Laura (tig-dalawa)', seq14: 'Tarangkahan, Kulungan, Kagubatan, Trono, Bulwagan', q17: 'Adolfo', q18: 'Menandro', q27: 'Menandro', q28: 'Florante', q29: 'Flerida', q30: 'Laura', q31: 'Etolya', q32: 'Magpakasal si Flerida kapalit ng paglaya ni Aladin', w33: 'KALAYAAN', w34: 'KATAPANGAN', w35: 'TAKSIL' }
};
