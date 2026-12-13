import { useState, type FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTenant } from "@/features/workspaces/TenantContext";

export function CreateBusinessDialog({
  triggerLabel = "Create business",
}: {
  triggerLabel?: string;
}) {
  const { activeWorkspace, createBusiness } = useTenant();
  const [open, setOpen] = useState(false);
  const [legalName, setLegalName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [taxId, setTaxId] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await createBusiness({
        legal_name: legalName,
        display_name: displayName,
        registration_number: registrationNumber,
        tax_identification_number: taxId,
        address,
        contact_email: email,
        contact_phone: phone,
        country: "Nigeria",
        currency: "NGN",
      });
      setLegalName("");
      setDisplayName("");
      setRegistrationNumber("");
      setTaxId("");
      setAddress("");
      setEmail("");
      setPhone("");
      setOpen(false);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Unable to create business",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={!activeWorkspace}>{triggerLabel}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a business</DialogTitle>
          <DialogDescription>
            Add an independent business under the active workspace.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <label htmlFor="legal-name" className="text-sm font-medium">
              Legal business name
            </label>
            <Input
              id="legal-name"
              value={legalName}
              onChange={(event) => setLegalName(event.target.value)}
              required
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <label htmlFor="display-name" className="text-sm font-medium">
              Display name
            </label>
            <Input
              id="display-name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="rc-number" className="text-sm font-medium">
              RC / registration number
            </label>
            <Input
              id="rc-number"
              value={registrationNumber}
              onChange={(event) => setRegistrationNumber(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="tax-id" className="text-sm font-medium">
              Tax ID
            </label>
            <Input
              id="tax-id"
              value={taxId}
              onChange={(event) => setTaxId(event.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <label htmlFor="address" className="text-sm font-medium">
              Business address
            </label>
            <Input
              id="address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="contact-email" className="text-sm font-medium">
              Contact email
            </label>
            <Input
              id="contact-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="contact-phone" className="text-sm font-medium">
              Contact phone
            </label>
            <Input
              id="contact-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-red-600 sm:col-span-2">
              {error}
            </p>
          )}
          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating…" : "Create business"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
