// Die lokale Startdatenbank enthält diese Produktkennungen. Der Worker prüft
// die Einträge im Zielkatalog und löst verpackte Produkte per Barcode auf.
type Product = { id: string; name: string; barcode: string | null };
const oliveOil = {
  id: 'ba00e36d-2a23-5607-b809-9b6f72d14e9d',
  name: 'Natives Olivenöl Extra',
  barcode: '4388860176179',
};
export const lasagnaProducts: Readonly<Record<string, Product>> = {
  'olive-oil': oliveOil,
  'vegetable-oil': oliveOil,
  onion: { id: '669fa5f9-cfe3-5c78-af75-964c9326efd8', name: 'Zwiebeln', barcode: null },
  garlic: { id: '2d5e8b74-f732-5ebb-bb29-87ad85bae5ea', name: 'Knoblauch', barcode: null },
  'sauce-salt': {
    id: '2a1683a5-a292-5e88-b373-cf8d39b846be',
    name: 'Jod Salz',
    barcode: '4337256064880',
  },
  tomatoes: {
    id: 'ec322111-e45b-4760-9248-2fa5489acc0d',
    name: 'Geschälte Tomaten',
    barcode: '8005110060007',
  },
  basil: {
    id: '8f4ce863-6d58-4615-b355-8ee606bed74c',
    name: 'Basilikum',
    barcode: '4012414037134',
  },
  zucchini: {
    id: '554d66a6-15e9-40c7-868f-6287a240a100',
    name: 'Zucchini',
    barcode: '4388844250628',
  },
  eggplant: {
    id: '24eef50d-7701-4332-a3a6-207c69e3ef0a',
    name: 'Aubergine',
    barcode: '4337256239639',
  },
  spinach: {
    id: '1e85a07a-1e66-4726-b906-3bdf00c4cc84',
    name: 'Babyspinat',
    barcode: '4000007080650',
  },
  pepper: {
    id: '68557780-50b7-4ecb-8f13-b600603e4a92',
    name: 'Schwarzer Pfeffer',
    barcode: '4388840221288',
  },
  'lasagna-sheets': {
    id: 'd6725c44-c3c9-4c43-9241-3b7716d15370',
    name: 'Lasagneplatten',
    barcode: '4063367315565',
  },
  ricotta: {
    id: '3982ad1d-0091-4cbd-825b-ed3991bd912b',
    name: 'Ricotta',
    barcode: '4311501747605',
  },
  mozzarella: {
    id: '49dc4b9e-dc0d-44ba-a432-5ab8dbf57b8b',
    name: 'Mozzarella gerieben',
    barcode: '4311596469864',
  },
  parmesan: {
    id: '94100c37-637f-46c7-99d0-9103295f8f9c',
    name: 'Parmesan',
    barcode: '4000915107807',
  },
};
