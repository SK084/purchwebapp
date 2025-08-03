import dbConnect from '@/lib/dbConnect'
import MaterialType from '@/models/MaterialType'

// Initial data for seeding the database
const initialMaterialTypes = [
  {
    category: 'Mill Equipment',
    items: [
      'Cane Carrier', 'Mill House', 'Mill Roller', 'Mill Drive', 'Mill Pinion', 'Mill Bearing',
      'Trash Plate', 'Roller Shaft', 'Roller Arcing', 'Juice Groove', 'Scraper', 'Mill Coupling'
    ]
  },
  {
    category: 'Boiler Equipment',
    items: [
      'Boiler House', 'Boiler Tubes', 'Boiler Drum', 'Steam Header', 'Feed Water Pump',
      'Economizer', 'Air Preheater', 'ID Fan', 'FD Fan', 'Bagasse Feeder', 'Ash Handling'
    ]
  },
  {
    category: 'Power Generation',
    items: [
      'Turbine', 'Generator', 'Alternator', 'Steam Turbine', 'Condensing Unit', 'Cooling Tower',
      'Power Transmission', 'Switchgear', 'Control Panel', 'Transformer'
    ]
  },
  {
    category: 'Process Equipment',
    items: [
      'Clarifier', 'Juice Heater', 'Juice Sulphiter', 'Evaporator', 'Pan', 'Crystallizer',
      'Condenser', 'Semikestner', 'Direct Contact Heater', 'Vacuum Filter', 'Filter Cloth',
      'Centrifugal Machine', 'Sugar Grader', 'Sugar Dryer', 'Sugar Cooler'
    ]
  },
  {
    category: 'Material Handling',
    items: [
      'Belt Conveyor', 'Chain Conveyor', 'Bucket Elevator', 'Screw Conveyor',
      'Hopper', 'Stacker', 'Reclaimer', 'Weighbridge', 'Magnetic Separator'
    ]
  },
  {
    category: 'Electrical & Instrumentation',
    items: [
      'Electrical Motors', 'Electrical Cables', 'Control Systems', 'PLC',
      'Instrumentation', 'Flow Meters', 'Level Sensors', 'Temperature Sensors',
      'Pressure Gauges', 'Control Valves', 'Actuators', 'VFD Drives'
    ]
  },
  {
    category: 'Spares & Components',
    items: [
      'Chain & Chain Spares', 'Bearings', 'Gearbox', 'Couplings', 'Pumps',
      'Valves', 'Pipes & Fittings', 'Gaskets', 'Seals', 'Fasteners'
    ]
  },
  {
    category: 'Process Consumables',
    items: [
      'Process Chemicals', 'Lab Chemicals', 'Laboratory Apparatus', 'Lubricants',
      'Filter Aid', 'Lime', 'Sulphur', 'Phosphoric Acid'
    ]
  },
  {
    category: 'Water Treatment',
    items: [
      'ETP', 'DM Plant', 'RO Plant', 'Water Softener', 'Chemical Dosing',
      'Filter Press', 'Clarifier Equipment', 'Ion Exchange Resin'
    ]
  },
  {
    category: 'Automation & Safety',
    items: [
      'Automation Systems', 'SCADA', 'DCS', 'Fire Fighting Equipment',
      'Safety Equipment', 'PPE', 'Environmental Monitoring'
    ]
  },
  {
    category: 'Maintenance Equipment',
    items: [
      'Welding Equipment', 'Cutting Tools', 'Testing Equipment',
      'Condition Monitoring', 'Hydraulic Equipment', 'Workshop Tools'
    ]
  },
  {
    category: 'Civil & Construction',
    items: [
      'Civil Construction', 'Steel Structure', 'Foundation Material',
      'Building Material', 'Paint & Coating', 'Insulation Material'
    ]
  },
  {
    category: 'Packaging',
    items: [
      'Packaging Material', 'Bags', 'Stitching Machine', 'Weighing Scale',
      'Bag Handling', 'Storage Solutions'
    ]
  }
]

// Seed function to initialize the database with material types
export async function seed() {
  try {
    await dbConnect()
    
    // Check if data already exists
    const count = await MaterialType.countDocuments()
    if (count === 0) {
      await MaterialType.insertMany(initialMaterialTypes)
      console.log('Material types seeded successfully')
    }
  } catch (error) {
    console.error('Error seeding material types:', error)
  }
} 