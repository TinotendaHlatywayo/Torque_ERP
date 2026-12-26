import { useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Download, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import api from '@/lib/api'
import { apiErrorMessage } from '@/lib/apiErrors'

type ImportResult = {
  imported: number
  failed: number
  errors: { row: number; message: string }[]
}

type ProductImportDialogProps = {
  branchId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onImported: () => Promise<void> | void
}

const TEMPLATE_HEADERS = [
  'name',
  'sku',
  'category',
  'unit',
  'selling_price',
  'barcode',
  'description',
  'track_stock',
  'is_active',
  'reorder_level',
]

const TEMPLATE_ROWS = [
  ['Brake Pad Set', 'BP-200', 'Brakes', 'SET', '38.50', '8901234567890', 'Front brake pad set for sedans', 'yes', 'yes', '5'],
  ['Oil Filter', 'OF-300', 'Filters', 'PCS', '9.75', '', 'Spin-on oil filter', 'yes', 'yes', '10'],
  ['Spark Plugs (4 Pack)', 'SP-8', 'Electrical', 'SET', '18.50', '', 'Four-pack spark plugs', 'yes', 'no', ''],
]

function escapeCsv(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

function downloadTemplate(): void {
  const csv = [TEMPLATE_HEADERS, ...TEMPLATE_ROWS]
    .map((row) => row.map(escapeCsv).join(','))
    .join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'product-import-template.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export function ProductImportDialog({ branchId, open, onOpenChange, onImported }: ProductImportDialogProps) {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const importMutation = useMutation({
    mutationFn: async (upload: File) => {
      const formData = new FormData()
      formData.append('file', upload)
      const response = await api.post<{ data: ImportResult }>(
        `/api/branches/${branchId}/products/import`,
        formData,
      )
      return response.data.data
    },
    onSuccess: async (data) => {
      setResult(data)
      setFile(null)
      if (inputRef.current) {
        inputRef.current.value = ''
      }
      await onImported()
    },
  })

  const reset = () => {
    setFile(null)
    setResult(null)
    importMutation.reset()
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const close = () => {
    if (importMutation.isPending) {
      return
    }
    onOpenChange(false)
    reset()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          close()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Bulk import products</DialogTitle>
          <DialogDescription>
            Upload a CSV or Excel (.xlsx) file. Each row becomes a product in this branch.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          <div className="space-y-2">
            <Button type="button" variant="outline" className="gap-2" onClick={downloadTemplate}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Download import template
            </Button>
            <p className="text-xs text-muted-foreground">
              The template contains example rows. Required columns: <strong>name</strong>, <strong>sku</strong>, <strong>unit</strong> (unit code such as PCS) and <strong>selling_price</strong>. Optional: category, barcode, description, track_stock, is_active, reorder_level.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="import-file">Import file</Label>
            <Input
              id="import-file"
              ref={inputRef}
              type="file"
              accept=".csv,.txt,.xlsx"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null)
                setResult(null)
              }}
            />
          </div>

          {importMutation.isError && (
            <p role="alert" className="text-sm text-destructive">{apiErrorMessage(importMutation.error)}</p>
          )}

          {result && (
            <div role="status" className="space-y-2 rounded-lg border p-3 text-sm">
              <p className="font-semibold">
                {result.imported} imported{result.failed > 0 ? `, ${result.failed} failed` : ''}.
              </p>
              {result.errors.length > 0 && (
                <ul className="max-h-40 space-y-1 overflow-y-auto text-xs text-destructive">
                  {result.errors.map((error) => (
                    <li key={`${error.row}-${error.message}`}>Row {error.row}: {error.message}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={importMutation.isPending}>
            Close
          </Button>
          <Button
            className="gap-2"
            disabled={!file || importMutation.isPending}
            onClick={() => file && importMutation.mutate(file)}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            {importMutation.isPending ? 'Importing...' : 'Import products'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
