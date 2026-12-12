"use client";

import { useState, useTransition } from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  SaveIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AppLocale } from "@/i18n/routing";
import type { BusinessTypeTemplateItem } from "@/modules/plugins";
import { TourContentEditor } from "@/modules/tours/components/TourContentEditor";
import { isTourSiteContent } from "@/modules/tours/schemas";
import { updateTemplateContentAction } from "../actions";
import {
  parseAnyWebsiteContent,
  type AnyWebsiteContent,
} from "../content-union";
import type { BusinessTypeWithTemplate } from "../queries";
import { buildSubdomainUrl } from "../urls";
import { RestaurantContentEditor } from "./RestaurantContentEditor";

interface AdminDemosEditorProps {
  businessTypes: BusinessTypeWithTemplate[];
  typeTemplates?: BusinessTypeTemplateItem[];
}

export function AdminDemosEditor({
  businessTypes,
  typeTemplates = [],
}: AdminDemosEditorProps) {
  const appLocale = useLocale() as AppLocale;
  const t = useTranslations("AdminDemos");

  const [selectedTypeId, setSelectedTypeId] = useState(
    businessTypes[0]?.id ?? ""
  );
  const selectedType =
    businessTypes.find((item) => item.id === selectedTypeId) ??
    businessTypes[0];

  const [selectedTemplateKey, setSelectedTemplateKey] = useState(
    selectedType?.websiteTemplates[0]?.templateKey ?? ""
  );
  const activeTemplate =
    selectedType?.websiteTemplates.find(
      (item) => item.templateKey === selectedTemplateKey
    ) ?? selectedType?.websiteTemplates[0];

  const [editLocale, setEditLocale] = useState<AppLocale>(appLocale);
  const [content, setContent] = useState<AnyWebsiteContent | null>(
    activeTemplate?.content ?? null
  );
  const [phonesInput, setPhonesInput] = useState(
    activeTemplate?.content.shared.phones.join(", ") ?? ""
  );
  const [isPending, startTransition] = useTransition();

  const applySelectedTemplate = (
    nextTemplate: BusinessTypeWithTemplate["websiteTemplates"][number] | undefined
  ) => {
    setSelectedTemplateKey(nextTemplate?.templateKey ?? "");
    setContent(nextTemplate?.content ?? null);
    setPhonesInput(nextTemplate?.content.shared.phones.join(", ") ?? "");
  };

  const handleSelectBusinessType = (nextTypeId: string) => {
    setSelectedTypeId(nextTypeId);
    const nextType = businessTypes.find((item) => item.id === nextTypeId);
    applySelectedTemplate(nextType?.websiteTemplates[0]);
  };

  const handleSelectTemplate = (templateKey: string) => {
    const nextTpl = selectedType?.websiteTemplates.find(
      (item) => item.templateKey === templateKey
    );
    applySelectedTemplate(nextTpl);
  };

  const handleSave = () => {
    if (!activeTemplate || !content) return;

    const phones = phonesInput
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);

    const payload = {
      ...content,
      shared: { ...content.shared, phones },
    } as AnyWebsiteContent;

    const validated = parseAnyWebsiteContent(payload);
    if (!validated.success) {
      toast.error(t("saveError"));
      return;
    }

    startTransition(async () => {
      const result = await updateTemplateContentAction({
        websiteId: activeTemplate.id,
        content: validated.data,
      });

      if (!result.ok) {
        toast.error(t("saveError"));
        return;
      }

      setContent(validated.data);
      toast.success(t("saved"));
    });
  };

  const previewUrl = activeTemplate
    ? buildSubdomainUrl(activeTemplate.slug, editLocale)
    : null;

  return (
    <div className="flex flex-col gap-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {t("title")}
          </h1>

          {businessTypes.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="outline" size="sm" className="gap-2" />
                }
              >
                <span className="text-xs text-muted-foreground">
                  {t("businessTypeLabel")}:
                </span>
                <span className="font-medium">
                  {selectedType?.name[appLocale] ?? selectedType?.id}
                </span>
                <ChevronDownIcon className="size-3.5 text-muted-foreground" />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="start" className="w-56">
                {businessTypes.map((item) => (
                  <DropdownMenuItem
                    key={item.id}
                    onClick={() => handleSelectBusinessType(item.id)}
                    className="flex items-center justify-between gap-2"
                  >
                    <span>{item.name[appLocale] ?? item.id}</span>
                    {item.id === selectedType?.id && (
                      <CheckIcon className="size-3.5" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {selectedType && selectedType.websiteTemplates.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="outline" size="sm" className="gap-2" />
                }
              >
                <span className="font-mono text-xs">
                  {activeTemplate?.templateName?.[appLocale] ??
                    activeTemplate?.templateKey}
                </span>
                <ChevronDownIcon className="size-3.5 text-muted-foreground" />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="start" className="w-56">
                {selectedType.websiteTemplates.map((tpl) => (
                  <DropdownMenuItem
                    key={tpl.id}
                    onClick={() => handleSelectTemplate(tpl.templateKey)}
                    className="flex items-center justify-between gap-2"
                  >
                    <span>{tpl.templateName?.[appLocale] ?? tpl.templateKey}</span>
                    {tpl.templateKey === activeTemplate?.templateKey && (
                      <CheckIcon className="size-3.5" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="flex items-center gap-2">
          {previewUrl && (
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "gap-1.5",
              })}
            >
              <span>{t("openDemo")}</span>
              <ExternalLinkIcon className="size-3.5" />
            </a>
          )}

          {activeTemplate && (
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={handleSave}
              className="gap-1.5"
            >
              <SaveIcon className="size-3.5" />
              <span>{isPending ? t("saving") : t("saveButton")}</span>
            </Button>
          )}
        </div>
      </div>

      {selectedType && (
        <div className="flex flex-wrap items-center gap-2">
          {typeTemplates
            .filter((tpl) => tpl.businessTypeId === selectedType.id)
            .map((tpl) => (
              <Badge
                key={tpl.id}
                variant={tpl.templateKind === "website" ? "default" : "outline"}
                className="font-mono text-xs"
              >
                {selectedType.id} · {tpl.templateKind} · {tpl.templateKey}
              </Badge>
            ))}
        </div>
      )}

      {!activeTemplate || !content ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {t("noTemplates")}
          </CardContent>
        </Card>
      ) : isTourSiteContent(content) ? (
        <TourContentEditor
          businessId={activeTemplate.id}
          editLocale={editLocale}
          onEditLocaleChange={setEditLocale}
          content={content}
          onContentChange={(updater) =>
            setContent((prev) =>
              prev && isTourSiteContent(prev) ? updater(prev) : prev
            )
          }
          phonesInput={phonesInput}
          onPhonesInputChange={setPhonesInput}
        />
      ) : (
        <RestaurantContentEditor
          slug={activeTemplate.slug}
          editLocale={editLocale}
          onEditLocaleChange={setEditLocale}
          content={content}
          onContentChange={(updater) =>
            setContent((prev) =>
              prev && !isTourSiteContent(prev) ? updater(prev) : prev
            )
          }
          phonesInput={phonesInput}
          onPhonesInputChange={setPhonesInput}
        />
      )}
    </div>
  );
}
