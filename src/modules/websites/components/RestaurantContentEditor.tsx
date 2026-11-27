"use client";

import { PlusIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { LOCALE_META, routing, type AppLocale } from "@/i18n/routing";
import { RESTAURANT_MAX_CHARS } from "../constants";
import type { RestaurantContent, RestaurantLocaleContent } from "../schemas";

interface RestaurantContentEditorProps {
  slug: string;
  editLocale: AppLocale;
  onEditLocaleChange: (locale: AppLocale) => void;
  content: RestaurantContent;
  onContentChange: (
    updater: (prev: RestaurantContent) => RestaurantContent
  ) => void;
  phonesInput: string;
  onPhonesInputChange: (value: string) => void;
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

export function RestaurantContentEditor({
  slug,
  editLocale,
  onEditLocaleChange,
  content,
  onContentChange,
  phonesInput,
  onPhonesInputChange,
}: RestaurantContentEditorProps) {
  const t = useTranslations("AdminDemos");
  const activeCopy = content.languages[editLocale];

  const updateLocaleContent = (
    updater: (prev: RestaurantLocaleContent) => RestaurantLocaleContent
  ) => {
    onContentChange((prev) => ({
      ...prev,
      languages: {
        ...prev.languages,
        [editLocale]: updater(prev.languages[editLocale]),
      },
    }));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={editLocale}
          onValueChange={(value) => {
            if (
              typeof value === "string" &&
              (routing.locales as readonly string[]).includes(value)
            ) {
              onEditLocaleChange(value as AppLocale);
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
          {slug}.localhost:3000
        </Badge>
      </div>

      <Tabs defaultValue="hero" className="w-full">
        <TabsList>
          <TabsTrigger value="hero">{t("tabs.hero")}</TabsTrigger>
          <TabsTrigger value="spaces">{t("tabs.spaces")}</TabsTrigger>
          <TabsTrigger value="menu">
            {t("tabs.menu")} ({activeCopy.menu.length})
          </TabsTrigger>
          <TabsTrigger value="contact">{t("tabs.contact")}</TabsTrigger>
        </TabsList>

        <TabsContent value="hero" className="pt-2">
          <Card>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="site-brand">{t("fields.brandShort")}</Label>
                  <CharCount
                    current={activeCopy.brandShort.length}
                    max={RESTAURANT_MAX_CHARS.brandShort}
                  />
                </div>
                <Input
                  id="site-brand"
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
                  <Label htmlFor="site-badge">{t("fields.badge")}</Label>
                  <CharCount
                    current={activeCopy.badge.length}
                    max={RESTAURANT_MAX_CHARS.badge}
                  />
                </div>
                <Input
                  id="site-badge"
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
                  <Label htmlFor="site-name">{t("fields.name")}</Label>
                  <CharCount
                    current={activeCopy.name.length}
                    max={RESTAURANT_MAX_CHARS.name}
                  />
                </div>
                <Input
                  id="site-name"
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
                  <Label htmlFor="site-subtitle">{t("fields.subtitle")}</Label>
                  <CharCount
                    current={activeCopy.subtitle.length}
                    max={RESTAURANT_MAX_CHARS.subtitle}
                  />
                </div>
                <Textarea
                  id="site-subtitle"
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
                  <Label htmlFor="site-hours">{t("fields.hours")}</Label>
                  <CharCount
                    current={activeCopy.hours.length}
                    max={RESTAURANT_MAX_CHARS.hours}
                  />
                </div>
                <Input
                  id="site-hours"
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
                  <Label htmlFor="site-address">{t("fields.address")}</Label>
                  <CharCount
                    current={activeCopy.address.length}
                    max={RESTAURANT_MAX_CHARS.address}
                  />
                </div>
                <Input
                  id="site-address"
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
                              i === index ? { ...m, name: e.target.value } : m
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
                                    price: Number.isNaN(parsed) ? 0 : parsed,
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

        <TabsContent value="contact" className="pt-2">
          <Card>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="site-currency">{t("fields.currency")}</Label>
                <Input
                  id="site-currency"
                  maxLength={8}
                  value={content.shared.currency}
                  onChange={(e) =>
                    onContentChange((prev) => ({
                      ...prev,
                      shared: { ...prev.shared, currency: e.target.value },
                    }))
                  }
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="site-email">{t("fields.email")}</Label>
                <Input
                  id="site-email"
                  type="email"
                  value={content.shared.email}
                  onChange={(e) =>
                    onContentChange((prev) => ({
                      ...prev,
                      shared: { ...prev.shared, email: e.target.value },
                    }))
                  }
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="site-phones">{t("fields.phones")}</Label>
                <Input
                  id="site-phones"
                  value={phonesInput}
                  onChange={(e) => onPhonesInputChange(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
