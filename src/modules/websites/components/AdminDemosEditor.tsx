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
import { updateTemplateContentAction } from "../actions";
import type { BusinessTypeWithTemplate } from "../queries";
import { restaurantContentSchema, type RestaurantContent } from "../schemas";
import { RestaurantContentEditor } from "./RestaurantContentEditor";

interface AdminDemosEditorProps {
  businessTypes: BusinessTypeWithTemplate[];
  typeTemplates?: BusinessTypeTemplateItem[];
}

function getDemoPreviewUrl(slug: string, locale: AppLocale): string {
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim();
  const localePath = locale === "ka" ? "" : `/${locale}`;
  if (rootDomain) {
    return `https://${slug}.${rootDomain}${localePath}`;
  }
  return `http://${slug}.localhost:3000${localePath}`;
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

  const [editLocale, setEditLocale] = useState<AppLocale>(appLocale);
  const [content, setContent] = useState<RestaurantContent | null>(
    selectedType?.template?.content ?? null
  );
  const [phonesInput, setPhonesInput] = useState(
    selectedType?.template?.content.shared.phones.join(", ") ?? ""
  );
  const [isPending, startTransition] = useTransition();

  const handleSelectBusinessType = (nextTypeId: string) => {
    setSelectedTypeId(nextTypeId);
    const nextType = businessTypes.find((item) => item.id === nextTypeId);
    const nextContent = nextType?.template?.content ?? null;
    setContent(nextContent);
    setPhonesInput(nextContent?.shared.phones.join(", ") ?? "");
  };

  const handleSave = () => {
    if (!selectedType?.template || !content) return;

    const phones = phonesInput
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);

    const payload: RestaurantContent = {
      ...content,
      shared: { ...content.shared, phones },
    };

    const validated = restaurantContentSchema.safeParse(payload);
    if (!validated.success) {
      toast.error(t("saveError"));
      return;
    }

    const websiteId = selectedType.template.id;
    startTransition(async () => {
      const result = await updateTemplateContentAction({
        websiteId,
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

  const previewUrl = selectedType?.template
    ? getDemoPreviewUrl(selectedType.template.slug, editLocale)
    : null;

  return (
    <div className="flex flex-col gap-6">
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

              <DropdownMenuContent align="start" className="w-52">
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

          {selectedType?.template && (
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
                {selectedType.id} · {tpl.templateKind}
              </Badge>
            ))}
        </div>
      )}

      {!selectedType?.template || !content ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {t("noTemplates")}
          </CardContent>
        </Card>
      ) : (
        <RestaurantContentEditor
          slug={selectedType.template.slug}
          editLocale={editLocale}
          onEditLocaleChange={setEditLocale}
          content={content}
          onContentChange={(updater) =>
            setContent((prev) => (prev ? updater(prev) : prev))
          }
          phonesInput={phonesInput}
          onPhonesInputChange={setPhonesInput}
        />
      )}
    </div>
  );
}
