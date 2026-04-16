import { X } from "lucide-react"

type PricingType = "retail" | "wholesale"

export interface VariantAttribute {
  attribute_name?: string
  attribute_value?: string | null
  custom_value?: string | null
}

export interface VariantItem {
  variant_id: number
  image?: string | null
  stock_quantity?: number | null
  low_threshold?: number | null
  cost_price?: number | null
  retail_price?: number | null
  wholesale_price?: number | null
  retail_max_quantity?: number | null
  wholesale_max_quantity?: number | null
  branch_id?: number | null
  barcode?: string | null
  expiry_date?: string | null
  description?: string | null
  sku?: string | null
  attributes?: VariantAttribute[]
}

interface VariantSelectorModalProps {
  isOpen: boolean
  title: string
  subtitle?: string
  salesType?: "retail" | "wholesale" | "both"
  variants: VariantItem[]
  loading?: boolean
  mode?: "selector" | "details"
  resolveImageUrl?: (rawPath?: string | null) => string | undefined
  getBranchName?: (branchId?: number | null) => string
  onClose: () => void
  onSelectVariant?: (variant: VariantItem) => void
  onAddVariantWithPricing?: (variant: VariantItem, pricingType: PricingType) => void
}

const getVariantLabel = (variant: VariantItem): string => {
  if (variant.attributes && variant.attributes.length > 0) {
    return variant.attributes
      .map((attr) => attr.attribute_name
        ? `${attr.attribute_name}: ${attr.attribute_value || attr.custom_value || "-"}`
        : (attr.attribute_value || attr.custom_value || "-"))
      .join(" / ")
  }
  return variant.sku || `Variant #${variant.variant_id}`
}

export default function VariantSelectorModal({
  isOpen,
  title,
  subtitle,
  salesType = "both",
  variants,
  loading = false,
  mode = "selector",
  resolveImageUrl,
  getBranchName,
  onClose,
  onSelectVariant,
  onAddVariantWithPricing,
}: VariantSelectorModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="w-full max-w-3xl rounded-[26px] bg-white p-4 shadow-2xl ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
            {subtitle ? <p className="text-sm text-slate-500">{subtitle}</p> : null}
          </div>
          <button
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-200/60 dark:bg-slate-900/60 dark:text-slate-100 dark:ring-slate-700"
            aria-label="Close"
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="py-8 text-center text-slate-500">Loading variants...</div>
        ) : (
          <div className="grid gap-3 max-h-[65vh] overflow-y-auto">
            {variants.map((variant) => {
              const label = getVariantLabel(variant)
              return (
                <div key={variant.variant_id} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 dark:bg-slate-900/40 dark:ring-slate-800">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="h-12 w-12 overflow-hidden rounded-lg bg-slate-200">
                        {variant.image ? (
                          <img
                            src={resolveImageUrl ? resolveImageUrl(variant.image) : (variant.image || "")}
                            alt={label}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-slate-500">N/A</div>
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{label}</p>
                        <p className="text-xs text-slate-500">Stock: {variant.stock_quantity || 0}</p>
                      </div>
                    </div>
                    <div className="min-w-[110px] text-right">
                      <p className="font-semibold text-teal-600">Retail: ETB {(variant.retail_price || 0).toLocaleString()}</p>
                      <p className="text-xs text-slate-500">Wholesale: ETB {(variant.wholesale_price || 0).toLocaleString()}</p>
                    </div>
                  </div>

                  {mode === "details" ? (
                    <div className="mt-3">
                      <button
                        onClick={() => onSelectVariant && onSelectVariant(variant)}
                        className="w-full rounded-xl bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-700 dark:bg-slate-200 dark:text-slate-900"
                      >
                        View Variant Details
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3">
                      {salesType === "retail" && (
                        <button
                          onClick={() => onAddVariantWithPricing && onAddVariantWithPricing(variant, "retail")}
                          className="w-full rounded-xl bg-teal-600 py-2 text-sm font-medium text-white hover:bg-teal-700"
                        >
                          Add Retail
                        </button>
                      )}
                      {salesType === "wholesale" && (
                        <button
                          onClick={() => onAddVariantWithPricing && onAddVariantWithPricing(variant, "wholesale")}
                          className="w-full rounded-xl bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700"
                        >
                          Add Wholesale
                        </button>
                      )}
                      {salesType === "both" && (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => onAddVariantWithPricing && onAddVariantWithPricing(variant, "retail")}
                            className="w-full rounded-xl bg-teal-600 py-2 text-sm font-medium text-white hover:bg-teal-700"
                          >
                            Retail
                          </button>
                          <button
                            onClick={() => onAddVariantWithPricing && onAddVariantWithPricing(variant, "wholesale")}
                            className="w-full rounded-xl bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700"
                          >
                            Wholesale
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {mode === "details" && onSelectVariant && (
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <div>Branch: {getBranchName ? getBranchName(variant.branch_id) : "Not set"}</div>
                      <div>Low Threshold: {variant.low_threshold || 0}</div>
                      <div>Cost: ETB {(variant.cost_price || 0).toLocaleString()}</div>
                      <div>Barcode: {variant.barcode || "Not set"}</div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
