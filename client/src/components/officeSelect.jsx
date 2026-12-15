import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OFFICES, officeShort } from "@/lib/offices";

// `allLabel` adds an "every office" choice with the value "all".
export default function OfficeSelect({ id, value, onChange, offices = OFFICES, allLabel, className, ...props }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className={className} {...props}>
        <SelectValue placeholder="Choose an office">
          {value === "all" ? allLabel : officeShort(value)}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {allLabel ? <SelectItem value="all">{allLabel}</SelectItem> : null}
        {offices.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.name.startsWith(o.short) ? o.name : `${o.short}, ${o.name}`}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
