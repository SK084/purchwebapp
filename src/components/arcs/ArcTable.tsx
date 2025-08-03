'use client'

import { EyeIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { IARC } from '@/models/Arc'
import { toast } from 'react-hot-toast'

interface ArcTableProps {
  arcs: IARC[]
  isLoading?: boolean
  onEdit: (arc: IARC) => void
  onView: (arc: IARC) => void
  onDelete: (arc: IARC) => void
  onUndoDelete?: (arc: IARC) => void
  formatDateForDisplay: (date: string | undefined) => string
}

export default function ArcTable({
  arcs = [],
  isLoading = false,
  onEdit,
  onView,
  onDelete,
  onUndoDelete,
  formatDateForDisplay
}: ArcTableProps) {
  return (
    <div className="relative overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[50px]">S.No</TableHead>
            <TableHead>Item Groups</TableHead>
            <TableHead>Season</TableHead>
            <TableHead>ARC Date</TableHead>
            <TableHead>Documents</TableHead>
            <TableHead className="w-[100px] text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={6} className="h-24 text-center">
                Loading...
              </TableCell>
            </TableRow>
          ) : Array.isArray(arcs) && arcs.length > 0 ? (
            arcs.map((arc, index) => (
              <TableRow key={arc._id} className="group hover:bg-gray-50">
                <TableCell>{index + 1}</TableCell>
                <TableCell>
                  <div className="max-w-[300px] truncate">
                    {arc.itemGroups?.map((group: any, index: number) => (
                      <span key={`${arc._id}-${group._id || group.tempId || index}`}>
                        {index > 0 ? ', ' : ''}{group.name}
                      </span>
                    )) || 'No groups'}
                  </div>
                </TableCell>
                <TableCell>{arc.season || '-'}</TableCell>
                <TableCell>{formatDateForDisplay(arc.arcDate)}</TableCell>
                <TableCell>
                  {arc.documents?.length || 0} file(s)
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-x-4 group-hover:translate-x-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onView(arc)}
                      className="h-7 w-7"
                    >
                      <EyeIcon className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEdit(arc)}
                      className="h-7 w-7"
                    >
                      <PencilIcon className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        onDelete(arc);
                        toast((t) => (
                          <div className="flex items-center gap-2">
                            <span>ARC deleted</span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                onUndoDelete?.(arc);
                                toast.dismiss(t.id);
                              }}
                            >
                              Undo
                            </Button>
                          </div>
                        ), {
                          duration: 5000,
                        });
                      }}
                      className="h-7 w-7 text-red-500 hover:text-red-600"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={6} className="h-24 text-center">
                No ARCs found
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
} 