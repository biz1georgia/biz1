"use client";

import { useState, useTransition } from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  PlusIcon,
  SaveIcon,
  Trash2Icon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { LOCALE_META, routing, type AppLocale } from "@/i18n/routing";
import { updateTemplateContentAction } from "../actions";
import { RESTAURANT_MAX_CHARS } from "../constants";
import type { BusinessTypeWithTemplate } from "../queries";
import {
  restaurantContentSchema,
  type RestaurantContent,
  type RestaurantLocaleContent,
} from "../schemas";

interface AdminDemosEditorProps {
  businessTypes: BusinessTypeWithTemplate[];
}

function CharCount({ current, max }: { current: number; max: number }) {
  const isNearLimit = current >= max;
  return (
    <span
      className={`font-mono text-[11px] ${
        isNearLimit ? "text-destructive" : "text-muted-foreground"
      }`}
    >
      {current}/{max}
    </span>
  );
}

function getDemoPreviewUrl(slug: string, locale: AppLocale): string {
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim();
  const localePath = locale === "ka" ? "" : `/${locale}`;
  if (rootDomain) {
    return `https://${slug}.${rootDomain}${localePath}`;
  }
  return `http://${slug}.localhost:3000${localePath}`;
}

export function AdminDemosEditor({ businessTypes }: AdminDemosEditorProps) {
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

  const updateLocaleContent = (
    updater: (prev: RestaurantLocaleContent) => RestaurantLocaleContent
  ) => {
    setContent((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        languages: {
          ...prev.languages,
          [editLocale]: updater(prev.languages[editLocale]),
        },
      };
    });
  };

  const handleSave = () => {
    if (!selectedType?.template || !content) return;

    const phones = phonesInput
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);

    const payload: RestaurantContent = {
      ...content,
      shared: {
        ...content.shared,
        phones,
      },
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

  const activeCopy = content ? content.languages[editLocale] : null;
  const previewUrl = selectedType?.template
    ? getDemoPreviewUrl(selectedType.template.slug, editLocale)
    : null;

  return (
    <div className="flex flex-col gap-6">
      {/* Top Toolbar: Business Type Dropdown + Preview + Save */}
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

      {!selectedType?.template || !content || !activeCopy ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {t("noTemplates")}
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Edit Locale Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={editLocale}
              onValueChange={(value) => {
                if (
                  typeof value === "string" &&
                  (routing.locales as readonly string[]).includes(value)
                ) {
                  setEditLocale(value as AppLocale);
                }
              }}
            >
              <TabsList>
                {routing.locales.map((loc) => (
                  <TabsTrigger key={loc} value={loc}>
                    {LOCALE_META[loc].code} — {LOCALE_META[loc].name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <Badge variant="outline" className="font-mono text-xs">
              {selectedType.template.slug}.localhost:3000
            </Badge>
          </div>

          {/* Section Tabs */}
          <Tabs defaultValue="hero" className="w-full">
            <TabsList>
              <TabsTrigger value="hero">{t("tabs.hero")}</TabsTrigger>
              <TabsTrigger value="spaces">{t("tabs.spaces")}</TabsTrigger>
              <TabsTrigger value="menu">
                {t("tabs.menu")} ({activeCopy.menu.length})
              </TabsTrigger>
              <TabsTrigger value="contact">{t("tabs.contact")}</TabsTrigger>
            </TabsList>

            {/* Hero & Info */}
            <TabsContent value="hero" className="pt-2">
              <Card>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="demo-brand">
                        {t("fields.brandShort")}
                      </Label>
                      <CharCount
                        current={activeCopy.brandShort.length}
                        max={RESTAURANT_MAX_CHARS.brandShort}
                      />
                    </div>
                    <Input
                      id="demo-brand"
                      maxLength={RESTAURANT_MAX_CHARS.brandShort}
                      value={activeCopy.brandShort}
                      onChange={(e) =>
                        updateLocaleContent((prev) => ({
                          ...prev,
                          brandShort: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="demo-badge">{t("fields.badge")}</Label>
                      <CharCount
                        current={activeCopy.badge.length}
                        max={RESTAURANT_MAX_CHARS.badge}
                      />
                    </div>
                    <Input
                      id="demo-badge"
                      maxLength={RESTAURANT_MAX_CHARS.badge}
                      value={activeCopy.badge}
                      onChange={(e) =>
                        updateLocaleContent((prev) => ({
                          ...prev,
                          badge: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="demo-name">{t("fields.name")}</Label>
                      <CharCount
                        current={activeCopy.name.length}
                        max={RESTAURANT_MAX_CHARS.name}
                      />
                    </div>
                    <Input
                      id="demo-name"
                      maxLength={RESTAURANT_MAX_CHARS.name}
                      value={activeCopy.name}
                      onChange={(e) =>
                        updateLocaleContent((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="demo-subtitle">
                        {t("fields.subtitle")}
                      </Label>
                      <CharCount
                        current={activeCopy.subtitle.length}
                        max={RESTAURANT_MAX_CHARS.subtitle}
                      />
                    </div>
                    <Textarea
                      id="demo-subtitle"
                      rows={3}
                      maxLength={RESTAURANT_MAX_CHARS.subtitle}
                      value={activeCopy.subtitle}
                      onChange={(e) =>
                        updateLocaleContent((prev) => ({
                          ...prev,
                          subtitle: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="demo-hours">{t("fields.hours")}</Label>
                      <CharCount
                        current={activeCopy.hours.length}
                        max={RESTAURANT_MAX_CHARS.hours}
                      />
                    </div>
                    <Input
                      id="demo-hours"
                      maxLength={RESTAURANT_MAX_CHARS.hours}
                      value={activeCopy.hours}
                      onChange={(e) =>
                        updateLocaleContent((prev) => ({
                          ...prev,
                          hours: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="demo-address">
                        {t("fields.address")}
                      </Label>
                      <CharCount
                        current={activeCopy.address.length}
                        max={RESTAURANT_MAX_CHARS.address}
                      />
                    </div>
                    <Input
                      id="demo-address"
                      maxLength={RESTAURANT_MAX_CHARS.address}
                      value={activeCopy.address}
                      onChange={(e) =>
                        updateLocaleContent((prev) => ({
                          ...prev,
                          address: e.target.value,
                        }))
                      }
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Spaces (4) */}
            <TabsContent value="spaces" className="pt-2">
              <div className="grid gap-4 sm:grid-cols-2">
                {activeCopy.spaces.map((space, index) => (
                  <Card key={space.key} size="sm">
                    <CardHeader>
                      <CardTitle className="font-mono text-xs uppercase text-muted-foreground">
                        {space.key}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <Label htmlFor={`space-title-${space.key}`}>
                            {t("fields.spaceTitle")}
                          </Label>
                          <CharCount
                            current={space.title.length}
                            max={RESTAURANT_MAX_CHARS.spaceTitle}
                          />
                        </div>
                        <Input
                          id={`space-title-${space.key}`}
                          maxLength={RESTAURANT_MAX_CHARS.spaceTitle}
                          value={space.title}
                          onChange={(e) =>
                            updateLocaleContent((prev) => ({
                              ...prev,
                              spaces: prev.spaces.map((item, i) =>
                                i === index
                                  ? { ...item, title: e.target.value }
                                  : item
                              ),
                            }))
                          }
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <Label htmlFor={`space-desc-${space.key}`}>
                            {t("fields.spaceDescription")}
                          </Label>
                          <CharCount
                            current={space.description.length}
                            max={RESTAURANT_MAX_CHARS.spaceDescription}
                          />
                        </div>
                        <Textarea
                          id={`space-desc-${space.key}`}
                          rows={2}
                          maxLength={RESTAURANT_MAX_CHARS.spaceDescription}
                          value={space.description}
                          onChange={(e) =>
                            updateLocaleContent((prev) => ({
                              ...prev,
                              spaces: prev.spaces.map((item, i) =>
                                i === index
                                  ? { ...item, description: e.target.value }
                                  : item
                              ),
                            }))
                          }
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* Menu Items */}
            <TabsContent value="menu" className="pt-2">
              <div className="flex flex-col gap-4">
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => {
                      const defaultCategory =
                        activeCopy.categories.find((c) => c.id !== "all")?.id ??
                        "khinkali";
                      const newId = `dish-${Date.now()}`;
                      updateLocaleContent((prev) => ({
                        ...prev,
                        menu: [
                          ...prev.menu,
                          {
                            id: newId,
                            category: defaultCategory,
                            name: "New Dish",
                            price: 10,
                            description: "",
                            tags: [],
                            highlight: false,
                          },
                        ],
                      }));
                    }}
                  >
                    <PlusIcon className="size-3.5" />
                    <span>{t("fields.addItem")}</span>
                  </Button>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  {activeCopy.menu.map((item, index) => (
                    <Card key={item.id} size="sm">
                      <CardHeader className="flex flex-row items-center justify-between gap-2">
                        <CardDescription className="font-mono text-xs">
                          #{index + 1} · {item.category}
                        </CardDescription>
                        {activeCopy.menu.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={t("fields.removeItem")}
                            onClick={() =>
                              updateLocaleContent((prev) => ({
                                ...prev,
                                menu: prev.menu.filter((_, i) => i !== index),
                              }))
                            }
                          >
                            <Trash2Icon className="size-3.5 text-destructive" />
                          </Button>
                        )}
                      </CardHeader>

                      <CardContent className="grid gap-3 sm:grid-cols-3">
                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                          <div className="flex items-center justify-between">
                            <Label htmlFor={`item-name-${item.id}`}>
                              {t("fields.itemName")}
                            </Label>
                            <CharCount
                              current={item.name.length}
                              max={RESTAURANT_MAX_CHARS.itemName}
                            />
                          </div>
                          <Input
                            id={`item-name-${item.id}`}
                            maxLength={RESTAURANT_MAX_CHARS.itemName}
                            value={item.name}
                            onChange={(e) =>
                              updateLocaleContent((prev) => ({
                                ...prev,
                                menu: prev.menu.map((m, i) =>
                                  i === index
                                    ? { ...m, name: e.target.value }
                                    : m
                                ),
                              }))
                            }
                          />
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor={`item-price-${item.id}`}>
                            {t("fields.itemPrice")} ({content.shared.currency})
                          </Label>
                          <Input
                            id={`item-price-${item.id}`}
                            type="number"
                            min={0}
                            step="0.1"
                            value={item.price}
                            onChange={(e) => {
                              const parsed = Number.parseFloat(e.target.value);
                              updateLocaleContent((prev) => ({
                                ...prev,
                                menu: prev.menu.map((m, i) =>
                                  i === index
                                    ? {
                                        ...m,
                                        price: Number.isNaN(parsed)
                                          ? 0
                                          : parsed,
                                      }
                                    : m
                                ),
                              }));
                            }}
                          />
                        </div>

                        <div className="flex flex-col gap-1.5 sm:col-span-3">
                          <div className="flex items-center justify-between">
                            <Label htmlFor={`item-desc-${item.id}`}>
                              {t("fields.itemDescription")}
                            </Label>
                            <CharCount
                              current={item.description.length}
                              max={RESTAURANT_MAX_CHARS.itemDescription}
                            />
                          </div>
                          <Textarea
                            id={`item-desc-${item.id}`}
                            rows={2}
                            maxLength={RESTAURANT_MAX_CHARS.itemDescription}
                            value={item.description}
                            onChange={(e) =>
                              updateLocaleContent((prev) => ({
                                ...prev,
                                menu: prev.menu.map((m, i) =>
                                  i === index
                                    ? { ...m, description: e.target.value }
                                    : m
                                ),
                              }))
                            }
                          />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* Shared Contact */}
            <TabsContent value="contact" className="pt-2">
              <Card>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="demo-currency">
                      {t("fields.currency")}
                    </Label>
                    <Input
                      id="demo-currency"
                      maxLength={8}
                      value={content.shared.currency}
                      onChange={(e) =>
                        setContent((prev) =>
                          prev
                            ? {
                                ...prev,
                                shared: {
                                  ...prev.shared,
                                  currency: e.target.value,
                                },
                              }
                            : prev
                        )
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="demo-email">{t("fields.email")}</Label>
                    <Input
                      id="demo-email"
                      type="email"
                      value={content.shared.email}
                      onChange={(e) =>
                        setContent((prev) =>
                          prev
                            ? {
                                ...prev,
                                shared: {
                                  ...prev.shared,
                                  email: e.target.value,
                                },
                              }
                            : prev
                        )
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label htmlFor="demo-phones">{t("fields.phones")}</Label>
                    <Input
                      id="demo-phones"
                      value={phonesInput}
                      onChange={(e) => setPhonesInput(e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      )}
    </div>
  );
}
