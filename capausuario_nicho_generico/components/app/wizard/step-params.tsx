"use client";

import { PencilIcon } from "lucide-react";
import type { PackInfo } from "@capabase/core/client";
import { FileKindIcon } from "@/components/app/file-kind-icon";
import { ParamsFields, type ParamsValue } from "@/components/app/params-fields";
import { TemplateIcon } from "@/components/app/template-icon";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FORMAT_OPTIONS } from "@/lib/jobs";
import { fileSize } from "@/lib/format";

type Template = PackInfo["templates"][number];

interface StepParamsProps {
  name: string;
  onNameChange: (v: string) => void;
  files: Array<{ id: string; name: string; size: number }>;
  template: Template | undefined;
  params: ParamsValue;
  onParamsChange: (v: ParamsValue) => void;
  format: string;
  onFormatChange: (v: string) => void;
  onEditFiles: () => void;
  onEditTemplate: () => void;
}

export function StepParams({ name, onNameChange, files, template, params, onParamsChange, format, onFormatChange, onEditFiles, onEditTemplate }: StepParamsProps) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl text-foreground md:text-3xl">Revisa y ajusta</h1>
        <p className="mt-1 text-sm text-muted-foreground md:text-base">Todo lo de esta pantalla es opcional. Si no cambias nada, usamos los valores recomendados.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-semibold">Archivos ({files.length})</CardTitle>
            <Button variant="outline" size="sm" onClick={onEditFiles}>
              <PencilIcon aria-hidden />
              Editar
            </Button>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2">
              {files.map((f) => (
                <li key={f.id} className="flex items-center gap-2 text-sm">
                  <FileKindIcon name={f.name} className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{fileSize(f.size)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-semibold">Plantilla</CardTitle>
            <Button variant="outline" size="sm" onClick={onEditTemplate}>
              <PencilIcon aria-hidden />
              Cambiar
            </Button>
          </CardHeader>
          <CardContent className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-primary dark:text-foreground">
              <TemplateIcon name={template?.icon} className="size-5" />
            </span>
            <div>
              <p className="font-semibold">{template?.name ?? "Plantilla"}</p>
              <p className="text-sm text-muted-foreground">{template?.description}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-semibold">Parámetros opcionales</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="doc-name">Nombre del documento</Label>
              <Input id="doc-name" value={name} onChange={(e) => onNameChange(e.target.value)} maxLength={160} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="doc-format">Formato de descarga</Label>
              <Select value={format} onValueChange={onFormatChange}>
                <SelectTrigger id="doc-format" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FORMAT_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <ParamsFields value={params} onChange={onParamsChange} idPrefix="wizard" />
        </CardContent>
      </Card>
    </div>
  );
}
