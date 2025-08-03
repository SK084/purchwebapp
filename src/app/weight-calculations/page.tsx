'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Label } from '@/components/ui/label'
import { toast } from 'react-hot-toast'
import RoundMaterialCard from '@/components/weight-calculations/RoundMaterialCard'
import { steelStandards } from '@/data/steelStandards'
import { fastenerStandards } from '@/data/fastenerStandards'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface Calculation {
  type: string
  material: string
  dimensions: {
    [key: string]: number | string
  }
  result: number
  timestamp: string
}

export default function WeightCalculationsPage() {
  const [calculations, setCalculations] = useState<Calculation[]>([])
  const [material, setMaterial] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unitWeight, setUnitWeight] = useState('')
  const [roundDiameter, setRoundDiameter] = useState('')
  const [roundLength, setRoundLength] = useState('')
  const [structuralWeightPerMeter, setStructuralWeightPerMeter] = useState('')
  const [structuralLength, setStructuralLength] = useState<string>('')
  const [structuralSteelType, setStructuralSteelType] = useState<'ISA' | 'ISMB' | 'ISMC' | ''>('ISA')
  const [structuralSteelDesignation, setStructuralSteelDesignation] = useState('')

  useEffect(() => {
    if (structuralSteelType) {
      const defaultDesignation = steelStandards[structuralSteelType as keyof typeof steelStandards][0]?.designation || '';
      setStructuralSteelDesignation(defaultDesignation);
    }
  }, [structuralSteelType]);

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!material || !quantity || !unitWeight) {
      toast.error('Please fill in all fields')
      return
    }

    const qtyNum = parseFloat(quantity)
    const weightNum = parseFloat(unitWeight)

    if (isNaN(qtyNum) || isNaN(weightNum)) {
      toast.error('Please enter valid numbers')
      return
    }

    try {
      const totalWeight = qtyNum * weightNum
      
      const newCalculation: Calculation = {
        type: 'Custom',
        material,
        dimensions: {
          quantity: qtyNum,
          unitWeight: weightNum
        },
        result: totalWeight,
        timestamp: new Date().toISOString()
      }

      setCalculations(prev => [newCalculation, ...prev])
      toast.success('Calculation added successfully')

      // Reset form
      setMaterial('')
      setQuantity('')
      setUnitWeight('')
    } catch (error) {
      console.error('Error calculating:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to calculate')
    }
  }

  const addCalculation = (calculation: Calculation) => {
    setCalculations(prev => [calculation, ...prev])
  }

  return (
    <div className="container mx-auto py-4 space-y-4">
      <h1 className="text-2xl font-bold">Weight Calculations</h1>
      
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">New Calculation</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCalculate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col space-y-1">
                  <Label htmlFor="material" className="text-sm">Material</Label>
                  <Input
                    id="material"
                    placeholder="Name"
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                  />
                </div>
                <div className="flex flex-col space-y-1">
                  <Label htmlFor="quantity" className="text-sm">Quantity</Label>
                  <Input
                    id="quantity"
                    type="number"
                    placeholder="Qty"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </div>
                <div className="flex flex-col space-y-1">
                  <Label htmlFor="unitWeight" className="text-sm">Unit Weight (kg)</Label>
                  <Input
                    id="unitWeight"
                    type="number"
                    step="0.01"
                    placeholder="Unit Wt."
                    value={unitWeight}
                    onChange={(e) => setUnitWeight(e.target.value)}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full text-sm py-2">Calculate Total Weight</Button>
            </form>
          </CardContent>
        </Card>

        <RoundMaterialCard onCalculationSaved={addCalculation} />
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Round Bar / Tor Steel Calculation</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => {
              e.preventDefault();
              if (!roundDiameter || !roundLength) {
                toast.error('Please fill in diameter and length');
                return;
              }
              const diameterNum = parseFloat(roundDiameter);
              const lengthNum = parseFloat(roundLength);
              if (isNaN(diameterNum) || isNaN(lengthNum) || diameterNum <= 0 || lengthNum <= 0) {
                toast.error('Please enter valid positive numbers for diameter and length');
                return;
              }
              const calculatedWeight = (diameterNum * diameterNum) / 162 * lengthNum;
              addCalculation({
                type: 'Round Bar/Tor Steel',
                material: `Round Bar ${diameterNum}mm`,
                dimensions: {
                  diameter: diameterNum,
                  length: lengthNum,
                },
                result: calculatedWeight,
                timestamp: new Date().toISOString(),
              });
              setRoundDiameter('');
              setRoundLength('');
            }} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col space-y-1">
                  <Label htmlFor="roundDiameter" className="text-sm">Diameter (mm)</Label>
                  <Input
                    id="roundDiameter"
                    type="number"
                    step="0.1"
                    placeholder="e.g., 12"
                    value={roundDiameter}
                    onChange={(e) => setRoundDiameter(e.target.value)}
                  />
                </div>
                <div className="flex flex-col space-y-1">
                  <Label htmlFor="roundLength" className="text-sm">Length (meters)</Label>
                  <Input
                    id="roundLength"
                    type="number"
                    step="0.01"
                    placeholder="e.g., 6"
                    value={roundLength}
                    onChange={(e) => setRoundLength(e.target.value)}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full text-sm py-2">Calculate Round Bar Weight</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Structural Steel Calculation (ISA, ISMB, ISMC)</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => {
              e.preventDefault();
              if (!structuralSteelDesignation || structuralLength === '') {
                toast.error('Please select a steel designation and fill in length');
                return;
              }
              const selectedSteel = steelStandards[structuralSteelType as keyof typeof steelStandards].find(
                (s) => s.designation === structuralSteelDesignation
              );

              if (!selectedSteel) {
                toast.error('Selected steel designation not found.');
                return;
              }

              const weightPerMeterNum = selectedSteel.weightPerMeter;
              const lengthNum = parseFloat(structuralLength);
              if (isNaN(lengthNum) || lengthNum <= 0) {
                toast.error('Please enter a valid positive number for length');
                return;
              }
              const calculatedWeight = weightPerMeterNum * lengthNum;
              addCalculation({
                type: 'Structural Steel',
                material: `Structural Steel (${structuralSteelDesignation})`,
                dimensions: {
                  designation: structuralSteelDesignation,
                  weightPerMeter: weightPerMeterNum,
                  length: lengthNum,
                },
                result: calculatedWeight,
                timestamp: new Date().toISOString(),
              });
              setStructuralSteelDesignation('');
              setStructuralLength('');
            }} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col space-y-1">
                  <Label htmlFor="structuralSteelType" className="text-sm">Steel Type</Label>
                  <Select onValueChange={(value: 'ISA' | 'ISMB' | 'ISMC') => {
                    setStructuralSteelType(value);
                    setStructuralSteelDesignation(''); // Reset designation when type changes
                  }} value={structuralSteelType}>
                    <SelectTrigger id="structuralSteelType">
                      <SelectValue placeholder="Select a type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ISA">ISA (Indian Standard Angle)</SelectItem>
                      <SelectItem value="ISMB">ISMB (Indian Standard Medium Weight Beam)</SelectItem>
                      <SelectItem value="ISMC">ISMC (Indian Standard Medium Channel)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col space-y-1">
                  <Label htmlFor="structuralSteelDesignation" className="text-sm">Designation</Label>
                  <Select onValueChange={setStructuralSteelDesignation} value={structuralSteelDesignation}>
                    <SelectTrigger id="structuralSteelDesignation">
                      <SelectValue placeholder="Select a designation" />
                    </SelectTrigger>
                    <SelectContent>
                      {structuralSteelType && steelStandards[structuralSteelType as keyof typeof steelStandards].map((steel) => (
                        <SelectItem key={steel.designation} value={steel.designation}>
                          {steel.designation} ({steel.weightPerMeter} kg/m)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex flex-col space-y-1">
                <Label htmlFor="structuralLength" className="text-sm">Length (meters)</Label>
                <Input
                  id="structuralLength"
                  type="number"
                  step="0.01"
                  placeholder="e.g., 5.0"
                  value={structuralLength === '' ? undefined : structuralLength}
                  onChange={(e) => setStructuralLength(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full text-sm py-2">Calculate Structural Steel Weight</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-bold mb-4">Calculation History</h2>
        <Card>
          <CardContent className="pt-6">
            {calculations.length === 0 ? (
              <p className="text-center text-gray-500">No calculations yet. Start calculating above!</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Material</TableHead>
                    <TableHead>Dimensions</TableHead>
                    <TableHead>Result (kg)</TableHead>
                    <TableHead>Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {calculations.map((calc, index) => (
                    <TableRow key={index}>
                      <TableCell>{calc.type}</TableCell>
                      <TableCell>{calc.material}</TableCell>
                      <TableCell>{Object.entries(calc.dimensions).map(([key, value]) => (
                        <div key={key}>{key}: {value}</div>
                      ))}</TableCell>
                      <TableCell>{calc.result.toFixed(2)}</TableCell>
                      <TableCell>{new Date(calc.timestamp).toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-bold mb-4">Indian Standard Fastener Weights</h2>

        <Card>
          <CardContent className="pt-6">
            <div className="space-y-8">
              {/* Group 1: Mild Steel Fasteners (Bolts & Nuts) */}
              <div>
                <h3 className="text-lg font-semibold mb-2">Mild Steel (MS) Fasteners</h3>
                <p className="text-sm text-gray-600 mb-2">Bolts</p>
                <Table className="mb-4">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Size (MM)</TableHead>
                      <TableHead>Size (Inch)</TableHead>
                      <TableHead>Weight (kg/1000 pcs)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fastenerStandards.bolts.map((bolt, index) => (
                      <TableRow key={index}>
                        <TableCell>{bolt.sizeMetric}</TableCell>
                        <TableCell>{bolt.sizeInch || ''}</TableCell>
                        <TableCell>{bolt.weightKgPer1000Ms !== undefined && bolt.weightKgPer1000Ms !== null ? bolt.weightKgPer1000Ms.toFixed(2) : ''}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <p className="text-sm text-gray-600 mb-2">Nuts</p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Size (MM)</TableHead>
                      <TableHead>Size (Inch)</TableHead>
                      <TableHead>Weight (kg/1000 pcs)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fastenerStandards.nuts.map((nut, index) => (
                      <TableRow key={index}>
                        <TableCell>{nut.sizeMetric}</TableCell>
                        <TableCell>{nut.sizeInch || ''}</TableCell>
                        <TableCell>{nut.weightKgPer1000Ms !== undefined && nut.weightKgPer1000Ms !== null ? nut.weightKgPer1000Ms.toFixed(2) : ''}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Group 2: High Tensile Bolts & Mild Steel Washers */}
              <div>
                <h3 className="text-lg font-semibold mb-2 mt-6">High Tensile (HT) Bolts & Mild Steel (MS) Washers</h3>
                <p className="text-sm text-gray-600 mb-2">High Tensile Bolts</p>
                <Table className="mb-4">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Size (MM)</TableHead>
                      <TableHead>Size (Inch)</TableHead>
                      <TableHead>Weight (kg/1000 pcs)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fastenerStandards.bolts.map((bolt, index) => (
                      <TableRow key={index}>
                        <TableCell>{bolt.sizeMetric}</TableCell>
                        <TableCell>{bolt.sizeInch || ''}</TableCell>
                        <TableCell>{bolt.weightKgPer1000Ht !== undefined && bolt.weightKgPer1000Ht !== null ? bolt.weightKgPer1000Ht.toFixed(2) : ''}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <p className="text-sm text-gray-600 mb-2">Mild Steel Washers</p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Size (MM)</TableHead>
                      <TableHead>Size (Inch)</TableHead>
                      <TableHead>Weight (kg/1000 pcs)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fastenerStandards.washers.map((washer, index) => (
                      <TableRow key={index}>
                        <TableCell>{washer.sizeMetric}</TableCell>
                        <TableCell>{washer.sizeInch || ''}</TableCell>
                        <TableCell>{washer.weightKgPer1000Ms !== undefined && washer.weightKgPer1000Ms !== null ? washer.weightKgPer1000Ms.toFixed(2) : ''}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Group 3: High Tensile Nuts & Washers */}
              <div>
                <h3 className="text-lg font-semibold mb-2 mt-6">High Tensile (HT) Nuts & Washers</h3>
                <p className="text-sm text-gray-600 mb-2">Nuts</p>
                <Table className="mb-4">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Size (MM)</TableHead>
                      <TableHead>Size (Inch)</TableHead>
                      <TableHead>Weight (kg/1000 pcs)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fastenerStandards.nuts.map((nut, index) => (
                      <TableRow key={index}>
                        <TableCell>{nut.sizeMetric}</TableCell>
                        <TableCell>{nut.sizeInch || ''}</TableCell>
                        <TableCell>{nut.weightKgPer1000Ht !== undefined && nut.weightKgPer1000Ht !== null ? nut.weightKgPer1000Ht.toFixed(2) : ''}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <p className="text-sm text-gray-600 mb-2">Washers</p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Size (MM)</TableHead>
                      <TableHead>Size (Inch)</TableHead>
                      <TableHead>Weight (kg/1000 pcs)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fastenerStandards.washers.map((washer, index) => (
                      <TableRow key={index}>
                        <TableCell>{washer.sizeMetric}</TableCell>
                        <TableCell>{washer.sizeInch || ''}</TableCell>
                        <TableCell>{washer.weightKgPer1000Ht !== undefined && washer.weightKgPer1000Ht !== null ? washer.weightKgPer1000Ht.toFixed(2) : ''}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
} 