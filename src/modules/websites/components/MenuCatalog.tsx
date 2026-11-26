"use client";

import { useMemo, useState } from "react";
import { SearchIcon } from "lucide-react";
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
import type { RestaurantMenuItem } from "../schemas";

interface MenuCategory {
  id: string;
  label: string;
}

interface MenuCatalogProps {
  categories: readonly MenuCategory[];
  items: readonly RestaurantMenuItem[];
  currency: string;
  searchPlaceholder: string;
  emptyMessage: string;
}

export function MenuCatalog({
  categories,
  items,
  currency,
  searchPlaceholder,
  emptyMessage,
}: MenuCatalogProps) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [query, setQuery] = useState("");

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory =
        activeCategory === "all" || item.category === activeCategory;
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;

      return (
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery) ||
        item.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [activeCategory, items, query]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((category) => (
            <Button
              key={category.id}
              type="button"
              size="sm"
              variant={activeCategory === category.id ? "default" : "outline"}
              onClick={() => setActiveCategory(category.id)}
            >
              {category.label}
            </Button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            className="pl-8"
          />
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {emptyMessage}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <Card
              key={item.id}
              size="sm"
              className={item.highlight ? "ring-primary/40" : undefined}
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="text-base">{item.name}</CardTitle>
                  <span className="shrink-0 font-mono text-sm font-semibold text-foreground">
                    {item.price.toFixed(item.price % 1 === 0 ? 0 : 2)}{" "}
                    {currency}
                  </span>
                </div>
                {item.description && (
                  <CardDescription className="line-clamp-2">
                    {item.description}
                  </CardDescription>
                )}
              </CardHeader>

              {item.tags.length > 0 && (
                <CardContent className="mt-auto flex flex-wrap gap-1.5 pt-0">
                  {item.tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant={item.highlight ? "secondary" : "outline"}
                      className="text-[11px]"
                    >
                      {tag}
                    </Badge>
                  ))}
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
