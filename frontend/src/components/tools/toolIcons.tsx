import {
  ScanLine, Sparkles, Scale, Megaphone, FileText, PenTool, Table2, QrCode, Pen,
  Package, PieChart, Percent, Globe, Landmark, ClipboardCheck, Waves, Timer,
  MessagesSquare, CheckSquare, Files,
} from 'lucide-react'

const MAP: Record<string, any> = {
  scan: ScanLine,
  sparkles: Sparkles,
  scale: Scale,
  megaphone: Megaphone,
  'file-text': FileText,
  pen: PenTool,
  table: Table2,
  qr: QrCode,
  signature: Pen,
  package: Package,
  pie: PieChart,
  percent: Percent,
  globe: Globe,
  landmark: Landmark,
  clipboard: ClipboardCheck,
  wave: Waves,
  timer: Timer,
  message: MessagesSquare,
  checklist: CheckSquare,
  files: Files,
}

export function toolIcon(name: string): any {
  return MAP[name] || Sparkles
}
