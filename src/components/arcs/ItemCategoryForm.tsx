'use client'

import { useState, useEffect } from 'react'
import { z } from 'zod'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ChevronUpDownIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline'
import { materialCategories } from '@/data/materialTypes'
import clsx from 'clsx'

interface Supplier {
  _id: string
  name: string
  authorizedBrands: string[]
}

const itemSchema = z.object({
  name: z.string().min(1, 'Item name is required'),
  brand: z.string().min(1, 'Brand is required'),
  unit: z.string().min(1, 'Unit is required'),
  quantity: z.number().min(1, 'Quantity must be at least 1'),
  discount: z.number().min(0).max(100, 'Discount must be between 0 and 100').optional(),
})

const categorySchema = z.object({
  name: z.string().min(1, 'Category is required'),
  supplierId: z.string().min(1, 'Supplier is required'),
  items: z.array(itemSchema).min(1, 'At least one item is required'),
  isExpanded: z.boolean().default(true),
})

const formSchema = z.object({
  categories: z.array(categorySchema),
})

type FormData = z.infer<typeof formSchema>

interface ItemCategoryFormProps {
  onSubmit: (data: FormData) => void
  suppliers: Supplier[]
}

export default function ItemCategoryForm({ onSubmit, suppliers }: ItemCategoryFormProps) {
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      categories: [
        {
          name: materialCategories[0].name,
          supplierId: '',
          items: [{ name: '', brand: '', unit: '', quantity: 1, discount: 0 }],
          isExpanded: true,
        },
      ],
    },
  })

  const { fields: categoryFields, append: appendCategory, remove: removeCategory } = useFieldArray({
    control: form.control,
    name: 'categories',
  })

  const handleSubmit = form.handleSubmit((data) => {
    onSubmit(data)
  })

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {categoryFields.map((categoryField, categoryIndex) => {
        const categoryItems = useFieldArray({
          control: form.control,
          name: `categories.${categoryIndex}.items`,
        })

        const selectedSupplier = suppliers.find(
          (s) => s._id === form.watch(`categories.${categoryIndex}.supplierId`)
        )

        const toggleExpanded = () => {
          form.setValue(
            `categories.${categoryIndex}.isExpanded`,
            !form.watch(`categories.${categoryIndex}.isExpanded`)
          )
        }

        return (
          <Card key={categoryField.id} className="relative">
            <CardHeader className="cursor-pointer" onClick={toggleExpanded}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <Select
                    value={form.watch(`categories.${categoryIndex}.name`)}
                    onValueChange={(value) => form.setValue(`categories.${categoryIndex}.name`, value)}
                  >
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {materialCategories.map((category) => (
                        <SelectItem key={category.name} value={category.name}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select
                    value={form.watch(`categories.${categoryIndex}.supplierId`)}
                    onValueChange={(value) => form.setValue(`categories.${categoryIndex}.supplierId`, value)}
                  >
                    <SelectTrigger className="w-[300px]">
                      <SelectValue placeholder="Select supplier" />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers.map((supplier) => (
                        <SelectItem key={supplier._id} value={supplier._id}>
                          {supplier.name}
                        </SelectItem>
                      ))}
                      <SelectItem value="new">+ Add New Supplier</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2">
                  {form.watch(`categories.${categoryIndex}.isExpanded`) ? (
                    <ChevronUpDownIcon className="h-5 w-5 rotate-180" />
                  ) : (
                    <ChevronUpDownIcon className="h-5 w-5" />
                  )}
                  {categoryIndex > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeCategory(categoryIndex)}
                    >
                      <TrashIcon className="h-5 w-5" />
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>

            {form.watch(`categories.${categoryIndex}.isExpanded`) && (
              <CardContent>
                <div className="space-y-4">
                  {categoryItems.fields.map((itemField, itemIndex) => (
                    <div key={itemField.id} className="grid grid-cols-5 gap-4">
                      <div>
                        <Label>Item</Label>
                        <Select
                          value={form.watch(`categories.${categoryIndex}.items.${itemIndex}.name`)}
                          onValueChange={(value) =>
                            form.setValue(`categories.${categoryIndex}.items.${itemIndex}.name`, value)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select item" />
                          </SelectTrigger>
                          <SelectContent>
                            {materialCategories
                              .find((c) => c.name === form.watch(`categories.${categoryIndex}.name`))
                              ?.items.map((item) => (
                                <SelectItem key={item} value={item}>
                                  {item}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>Brand/Make</Label>
                        <Select
                          value={form.watch(`categories.${categoryIndex}.items.${itemIndex}.brand`)}
                          onValueChange={(value) =>
                            form.setValue(`categories.${categoryIndex}.items.${itemIndex}.brand`, value)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select brand" />
                          </SelectTrigger>
                          <SelectContent>
                            {selectedSupplier && selectedSupplier._id !== 'new' ? (
                              selectedSupplier?.authorizedBrands.map((brand) => (
                                <SelectItem key={brand} value={brand}>
                                  {brand}
                                </SelectItem>
                              ))
                            ) : null}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>Unit</Label>
                        <Input
                          {...form.register(`categories.${categoryIndex}.items.${itemIndex}.unit`)}
                          placeholder="e.g. pcs, kg"
                        />
                      </div>

                      <div>
                        <Label>Quantity</Label>
                        <Input
                          type="number"
                          defaultValue={1}
                          min={1}
                          {...form.register(`categories.${categoryIndex}.items.${itemIndex}.quantity`, {
                            valueAsNumber: true,
                          })}
                        />
                      </div>

                      <div>
                        <Label>Discount %</Label>
                        <Input
                          type="number"
                          defaultValue={0}
                          min={0}
                          max={100}
                          {...form.register(`categories.${categoryIndex}.items.${itemIndex}.discount`, {
                            valueAsNumber: true,
                          })}
                        />
                      </div>

                      {itemIndex > 0 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => categoryItems.remove(itemIndex)}
                          className="mt-6"
                        >
                          <TrashIcon className="h-5 w-5" />
                        </Button>
                      )}
                    </div>
                  ))}

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      categoryItems.append({
                        name: '',
                        brand: '',
                        unit: '',
                        quantity: 1,
                        discount: 0,
                      })
                    }
                    className="mt-4"
                  >
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Add Item
                  </Button>
                </div>
              </CardContent>
            )}
          </Card>
        )
      })}

      <div className="flex justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            appendCategory({
              name: materialCategories[0].name,
              supplierId: '',
              items: [{ name: '', brand: '', unit: '', quantity: 1, discount: 0 }],
              isExpanded: true,
            })
          }
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          Add Category
        </Button>

        <Button type="submit">Submit</Button>
      </div>
    </form>
  )
}
