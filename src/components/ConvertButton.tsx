import { Button } from "@/components/ui/button";

// Direct conversion cannot provide a server-bound quote or reviewed confirmation.
// Keep this legacy entry point closed until the quote contract is implemented.
export function ConvertButton({
  label = "Convert CCT → CCPT",
}: {
  amount: number;
  onDone?: () => void;
  label?: string;
}) {
  return (
    <Button disabled variant="outline" size="sm" title="A verified conversion quote is required">
      {label}
    </Button>
  );
}
