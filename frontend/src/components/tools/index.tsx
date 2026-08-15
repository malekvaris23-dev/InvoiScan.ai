import { ToolExtractor, ToolCopilot, ToolTaxChecker, ToolPaymentRecovery, ToolContractSummarizer } from '@/components/tools/aiTools'
import { ToolInvoiceStudio, ToolBulkCsv, ToolQrPayment, ToolSignature, ToolPackingSlip } from '@/components/tools/invoiceTools'
import { ToolExpensePnl, ToolMargin, ToolMultiCurrency, ToolSalesTax, ToolRetainer } from '@/components/tools/financeTools'
import { ToolCashFlow, ToolLateFee, ToolDispute, ToolAudit, ToolPdfSuite } from '@/components/tools/businessTools'

export const TOOL_COMPONENTS: Record<string, () => JSX.Element> = {
  'ai-invoice-receipt-extractor': ToolExtractor,
  'small-business-ai-copilot': ToolCopilot,
  'invoice-mismatch-tax-checker': ToolTaxChecker,
  'ai-payment-recovery-followup': ToolPaymentRecovery,
  'vendor-contract-summarizer': ToolContractSummarizer,
  'smart-invoice-studio': ToolInvoiceStudio,
  'bulk-csv-invoice-manager': ToolBulkCsv,
  'invoice-qr-payment-generator': ToolQrPayment,
  'digital-signature-studio': ToolSignature,
  'print-ready-packing-slip': ToolPackingSlip,
  'expense-intelligence-pnl': ToolExpensePnl,
  'profit-margin-markup-calculator': ToolMargin,
  'multi-currency-invoice-converter': ToolMultiCurrency,
  'dynamic-us-sales-tax-calculator': ToolSalesTax,
  'client-retainer-calculator': ToolRetainer,
  'cash-flow-predictor': ToolCashFlow,
  'late-fee-interest-calculator': ToolLateFee,
  'client-dispute-vendor-issue-resolver': ToolDispute,
  'audit-financial-checklist-generator': ToolAudit,
  'pdf-document-utility-suite': ToolPdfSuite,
}
