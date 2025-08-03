export interface MaterialCategory {
  name: string
  items: string[]
}

export const materialCategories: MaterialCategory[] = [
  {
    name: 'Raw Materials',
    items: [
      'Metals',
      'Plastics',
      'Wood',
      'Textiles',
      'Glass',
      'Rubber',
      'Ceramics'
    ]
  },
  {
    name: 'Packaging Materials',
    items: [
      'Cardboard Boxes',
      'Plastic Containers',
      'Bags',
      'Films',
      'Tapes',
      'Labels',
      'Pallets'
    ]
  },
  {
    name: 'Industrial Equipment',
    items: [
      'Manufacturing Machinery',
      'Processing Equipment',
      'Testing Equipment',
      'Material Handling Equipment',
      'Safety Equipment',
      'Tools and Dies',
      'Measurement Instruments'
    ]
  },
  {
    name: 'Consumables',
    items: [
      'Lubricants',
      'Cleaning Supplies',
      'Office Supplies',
      'Safety Gear',
      'Maintenance Items',
      'Laboratory Supplies',
      'Disposables'
    ]
  },
  {
    name: 'Chemicals',
    items: [
      'Industrial Chemicals',
      'Cleaning Agents',
      'Solvents',
      'Adhesives',
      'Coatings',
      'Treatment Chemicals',
      'Laboratory Chemicals'
    ]
  }
] 