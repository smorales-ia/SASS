import {
  BookOpenIcon,
  ClipboardListIcon,
  Columns3Icon,
  FileTextIcon,
  ListChecksIcon,
  MailIcon,
  SparklesIcon,
  type LucideIcon,
} from "lucide-react";

/** Mapa de nombres de ícono lucide (definidos en las plantillas del nicho) a componentes */
const ICONS: Record<string, LucideIcon> = {
  FileText: FileTextIcon,
  Columns3: Columns3Icon,
  ClipboardList: ClipboardListIcon,
  BookOpen: BookOpenIcon,
  Mail: MailIcon,
  ListChecks: ListChecksIcon,
  Sparkles: SparklesIcon,
};

export function templateIcon(name: string | undefined): LucideIcon {
  return (name && ICONS[name]) || FileTextIcon;
}

export function TemplateIcon({ name, className }: { name?: string; className?: string }) {
  const Icon = templateIcon(name);
  return <Icon className={className} aria-hidden />;
}
