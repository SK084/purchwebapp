'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'react-hot-toast'

// Material densities in kg/m³
const MATERIAL_DENSITIES = {
  // Steels
  'carbon-steel': 7850,
  'stainless-steel-304': 8000,
  'stainless-steel-316': 8027,
  'tool-steel': 7800,
  'alloy-steel': 7850,
  
  // Non-ferrous Metals
  'aluminum-6061': 2700,
  'aluminum-7075': 2810,
  'copper': 8940,
  'brass': 8500,
  'bronze': 8800,
  'titanium': 4500,
  
  // Cast Metals
  'cast-iron-gray': 7200,
  'cast-iron-ductile': 7100,
  'cast-steel': 7850,
  
  // Other Metals
  'zinc': 7140,
  'nickel': 8908,
  'lead': 11340,
  'tin': 7310
}

// Material display names
const MATERIAL_NAMES = {
  // Steels
  'carbon-steel': 'Carbon Steel',
  'stainless-steel-304': 'Stainless Steel 304',
  'stainless-steel-316': 'Stainless Steel 316',
  'tool-steel': 'Tool Steel',
  'alloy-steel': 'Alloy Steel',
  
  // Non-ferrous Metals
  'aluminum-6061': 'Aluminum 6061',
  'aluminum-7075': 'Aluminum 7075',
  'copper': 'Copper',
  'brass': 'Brass',
  'bronze': 'Bronze',
  'titanium': 'Titanium',
  
  // Cast Metals
  'cast-iron-gray': 'Cast Iron (Gray)',
  'cast-iron-ductile': 'Cast Iron (Ductile)',
  'cast-steel': 'Cast Steel',
  
  // Other Metals
  'zinc': 'Zinc',
  'nickel': 'Nickel',
  'lead': 'Lead',
  'tin': 'Tin'
}

interface RoundMaterialCardProps {
  onCalculationSaved: (calculation: {
    type: string
    material: string
    dimensions: {
      [key: string]: number
    }
    result: number
    timestamp: string
  }) => void
}

export default function RoundMaterialCard({ onCalculationSaved }: RoundMaterialCardProps) {
  const [dimensions, setDimensions] = useState({
    outerDiameter: '',
    innerDiameter: '',
    length: '',
    material: 'carbon-steel',
    quantity: '1'
  })
  const [result, setResult] = useState<number | null>(null)
  const [isCalculating, setIsCalculating] = useState(false)

  // Get the current material's density
  const currentDensity = MATERIAL_DENSITIES[dimensions.material as keyof typeof MATERIAL_DENSITIES]
  const currentMaterialName = MATERIAL_NAMES[dimensions.material as keyof typeof MATERIAL_NAMES]

  const validateInputs = () => {
    const od = parseFloat(dimensions.outerDiameter)
    const id = parseFloat(dimensions.innerDiameter)
    const length = parseFloat(dimensions.length)
    const quantity = parseFloat(dimensions.quantity)

    if (!dimensions.outerDiameter || !dimensions.innerDiameter || !dimensions.length || !dimensions.quantity) {
      toast.error('Please fill in all dimensions')
      return false
    }

    if (isNaN(od) || isNaN(id) || isNaN(length) || isNaN(quantity)) {
      toast.error('Please enter valid numbers for all dimensions')
      return false
    }

    if (od <= 0 || id < 0 || length <= 0 || quantity <= 0) {
      toast.error('Dimensions and quantity must be positive numbers')
      return false
    }

    if (id >= od) {
      toast.error('Inner diameter must be smaller than outer diameter')
      return false
    }

    return true
  }

  const calculateWeight = async () => {
    try {
      if (!validateInputs()) {
        return
      }

      setIsCalculating(true)

      const od = parseFloat(dimensions.outerDiameter)
      const id = parseFloat(dimensions.innerDiameter)
      const length = parseFloat(dimensions.length)
      const quantity = parseFloat(dimensions.quantity)
      const density = MATERIAL_DENSITIES[dimensions.material as keyof typeof MATERIAL_DENSITIES]

      // Calculate volume in m³
      // Volume = π * length * (OD² - ID²) / 4
      const volume = Math.PI * (length / 1000) * ((Math.pow(od / 1000, 2) - Math.pow(id / 1000, 2))) / 4
      
      // Calculate weight in kg
      const unitWeight = volume * density
      const totalWeight = unitWeight * quantity
      const roundedWeight = parseFloat(totalWeight.toFixed(3))

      // Create calculation object
      const calculation = {
        type: 'Round Material',
        material: currentMaterialName,
        dimensions: {
          outerDiameter: od,
          innerDiameter: id,
          length,
          quantity
        },
        result: roundedWeight,
        timestamp: new Date().toISOString()
      }

      // Update UI and notify parent
      setResult(roundedWeight)
      onCalculationSaved(calculation)
      toast.success('Weight calculated successfully')

      // Reset form except material
      setDimensions(prev => ({
        ...prev,
        outerDiameter: '',
        innerDiameter: '',
        length: '',
        quantity: '1'
      }))
    } catch (error) {
      console.error('Error calculating weight:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to calculate weight')
    } finally {
      setIsCalculating(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setDimensions(prev => ({
      ...prev,
      [field]: value
    }))
    setResult(null)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Round Material Calculator</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => { e.preventDefault(); calculateWeight() }} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="material">Material</Label>
            <Select
              value={dimensions.material}
              onValueChange={(value) => handleInputChange('material', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select material" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(MATERIAL_NAMES).map(([key, name]) => (
                  <SelectItem key={key} value={key}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="outerDiameter">Outer Diameter (mm)</Label>
              <Input
                id="outerDiameter"
                type="number"
                step="0.1"
                placeholder="Enter outer diameter"
                value={dimensions.outerDiameter}
                onChange={(e) => handleInputChange('outerDiameter', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="innerDiameter">Inner Diameter (mm)</Label>
              <Input
                id="innerDiameter"
                type="number"
                step="0.1"
                placeholder="Enter inner diameter"
                value={dimensions.innerDiameter}
                onChange={(e) => handleInputChange('innerDiameter', e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="length">Length (mm)</Label>
              <Input
                id="length"
                type="number"
                step="0.1"
                placeholder="Enter length"
                value={dimensions.length}
                onChange={(e) => handleInputChange('length', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                step="1"
                placeholder="Enter quantity"
                value={dimensions.quantity}
                onChange={(e) => handleInputChange('quantity', e.target.value)}
              />
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isCalculating}
          >
            {isCalculating ? 'Calculating...' : 'Calculate Weight'}
          </Button>

          {result !== null && (
            <div className="mt-4 p-4 bg-secondary rounded-lg">
              <p className="text-center font-semibold">
                Total Weight: {result.toFixed(3)} kg
              </p>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  )
} 