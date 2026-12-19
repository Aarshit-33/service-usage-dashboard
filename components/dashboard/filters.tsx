import { useState } from "react";
import { CalendarDays, ChevronDown, Layers3, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { shift, type DateRange } from "@/lib/analytics";
import { shortDate } from "@/lib/format";

type FilterProps = {
  names: string[];
  bounds: DateRange;
  range: DateRange;
  service: string;
  onSelect: (service: string) => void;
  onRange: (range: DateRange) => void;
  reset: () => void;
  changed: boolean;
};

function DateFilter({ bounds, range, onRange }: Pick<FilterProps, "bounds" | "range" | "onRange">) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(range);
  const invalid =
    !draft.start ||
    !draft.end ||
    draft.start > draft.end ||
    draft.start < bounds.start ||
    draft.end > bounds.end;
  const label =
    (range.start !== range.end ? shortDate(range.start) + " – " : "") + shortDate(range.end, true);
  function apply(value: DateRange) {
    onRange(value);
    setOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setDraft(range);
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="control gap-2 max-sm:flex-1 max-sm:text-[13px]"
          aria-label={"Date range: " + label}
        >
          <CalendarDays className="text-muted-foreground" />
          {label}
          <ChevronDown className="ml-1 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        collisionPadding={16}
        align="end"
        className="w-80 max-w-[calc(100vw-2rem)] max-h-[var(--radix-popover-content-available-height)] space-y-4 overflow-auto rounded-xl"
        aria-label="Select date range"
      >
        <div>
          <p className="text-sm font-semibold">Date range</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Available {shortDate(bounds.start)} – {shortDate(bounds.end, true)}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {[7, 14, 0].map((count) => (
            <Button
              key={count}
              variant="secondary"
              size="sm"
              className="px-1 text-xs pointer-coarse:h-11"
              onClick={() =>
                apply({
                  start:
                    count && shift(bounds.end, 1 - count) > bounds.start
                      ? shift(bounds.end, 1 - count)
                      : bounds.start,
                  end: bounds.end,
                })
              }
            >
              {count ? "Last " + count + " days" : "All dates"}
            </Button>
          ))}
        </div>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!invalid) apply(draft);
          }}
        >
          {(["start", "end"] as const).map((key) => (
            <label key={key} className="flex items-center justify-between gap-3 text-sm font-medium">
              {key === "start" ? "From" : "To"}
              <input
                type="date"
                className="control w-44 border px-3 text-sm"
                required
                min={bounds.start}
                max={bounds.end}
                value={draft[key]}
                onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
              />
            </label>
          ))}
          {invalid && (
            <p role="alert" className="text-sm text-destructive">
              Choose a valid start and end within the available dates.
            </p>
          )}
          <Button type="submit" className="w-full pointer-coarse:h-11" disabled={invalid}>
            Apply range
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

export function Filters(props: FilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {props.changed && (
        <Button
          variant="ghost"
          className="text-muted-foreground max-sm:order-last"
          onClick={props.reset}
        >
          <RotateCcw /> Reset
        </Button>
      )}
      <Select
        value={props.service || "all"}
        onValueChange={(name) => props.onSelect(name === "all" ? "" : name)}
      >
        <SelectTrigger
          aria-label="Filter by service"
          className="control min-w-36 gap-3 bg-background max-sm:flex-1 max-sm:text-[13px]"
        >
          <span className="flex items-center gap-2">
            <Layers3 />
            <SelectValue />
          </span>
        </SelectTrigger>
        <SelectContent position="popper">
          <SelectItem value="all">All services</SelectItem>
          {props.names.map((name) => (
            <SelectItem key={name} value={name}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <DateFilter {...props} />
    </div>
  );
}
