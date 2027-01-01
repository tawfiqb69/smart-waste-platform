"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, CircleCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { requestSchema, TIME_SLOTS, todayInDhaka } from "@/lib/request-schema";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import FormField from "@/components/form-field";
import ImageUpload from "@/components/image-upload";
import PhoneForm from "@/components/phone-form";

const STEPS = ["Categories", "Quantity", "Pickup", "Review"];
const EMPTY_DETAIL = { weight: "", description: "", image: "" };
const EMPTY_PICKUP = {
  areaId: "",
  address: "",
  preferredDate: "",
  preferredSlot: "",
  instructions: "",
};
const FIELD_CLASS = "select-field w-full";

function ErrorText({ message }) {
  if (!message) return null;
  return (
    <p className="text-sm text-destructive" role="alert">
      {message}
    </p>
  );
}

export default function PickupForm() {
  const { data: session, isPending } = authClient.useSession();

  const [categories, setCategories] = useState([]);
  const [areas, setAreas] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState([]); // category ids
  const [details, setDetails] = useState({}); // keyed by category id
  const [pickup, setPickup] = useState(EMPTY_PICKUP);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const [categoryResult, areaResult] = await Promise.all([
          apiFetch("/api/categories"),
          apiFetch("/api/areas"),
        ]);
        setCategories(categoryResult.data);
        setAreas(areaResult.data);
      } catch (error) {
        setLoadError(error.message);
      }
      setIsLoading(false);
    }
    load();
  }, []);

  const chosen = categories.filter((c) => selected.includes(c._id));
  const detailOf = (id) => details[id] || EMPTY_DETAIL;
  const area = areas.find((a) => a._id === pickup.areaId);
  const estimate = chosen.reduce(
    (sum, c) => sum + Number(detailOf(c._id).weight) * c.pricePerKg,
    0,
  );

  function toggle(id) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  // Uses the previous state, because an image upload can finish late.
  function setDetail(id, key, value) {
    setDetails((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || EMPTY_DETAIL), [key]: value },
    }));
  }

  function setField(key, value) {
    setPickup((prev) => ({ ...prev, [key]: value }));
  }

  function buildBody() {
    return {
      items: chosen.map((c) => {
        const detail = detailOf(c._id);
        return {
          categoryId: c._id,
          estimatedWeight: Number(detail.weight),
          description: detail.description,
          image: detail.image,
        };
      }),
      ...pickup,
    };
  }

  // Returns the errors of the current step. Empty means it is valid.
  function checkStep() {
    const body = buildBody();
    const found = {};

    if (step === 0 || step === 1) {
      if (chosen.length === 0) return { form: "Select at least one category" };
      if (chosen.length > 20) return { form: "Select 20 categories or fewer" };
    }

    if (step === 1) {
      const result = requestSchema.shape.items.safeParse(body.items);
      for (const issue of result.error?.issues || []) {
        const [index, field] = issue.path;
        found[`${body.items[index].categoryId}-${field}`] = issue.message;
      }
    }

    if (step === 2) {
      const result = requestSchema.omit({ items: true }).safeParse(body);
      for (const issue of result.error?.issues || []) {
        found[issue.path[0]] = issue.message;
      }
    }

    return found;
  }

  function goNext() {
    const found = checkStep();
    setErrors(found);
    if (Object.keys(found).length === 0) setStep(step + 1);
  }

  function goBack() {
    setErrors({});
    setStep(step - 1);
  }

  async function handleSubmit() {
    const result = requestSchema.safeParse(buildBody());
    if (!result.success) return setErrors({ form: result.error.issues[0].message });

    setErrors({});
    setIsSubmitting(true);
    try {
      const response = await apiFetch("/api/requests", {
        method: "POST",
        body: JSON.stringify(result.data),
      });
      setCreated(response.data);
    } catch (error) {
      setErrors({ form: error.message });
    }
    setIsSubmitting(false);
  }

  function reset() {
    setStep(0);
    setSelected([]);
    setDetails({});
    setPickup(EMPTY_PICKUP);
    setErrors({});
    setCreated(null);
  }

  if (isPending || isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-14 animate-pulse rounded-xl bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }
  if (loadError) return <ErrorText message={loadError} />;
  if (session?.user && !session.user.phone) return <PhoneForm />;

  if (created) {
    return (
      <div className="mx-auto max-w-md space-y-3 rounded-2xl border bg-card p-8 text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-success/10 text-success">
          <CircleCheck className="size-8" />
        </span>
        <h2 className="text-xl font-semibold">Request submitted</h2>
        <p>
          Request number: <strong className="break-all">{created.requestNumber}</strong>
        </p>
        <p className="text-muted-foreground">Estimated fee: ৳{created.estimatedFee.toFixed(2)}</p>
        <div className="flex flex-wrap justify-center gap-2 pt-3">
          <Button onClick={reset}>New request</Button>
          <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
            Go to dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (categories.length === 0 || areas.length === 0) {
    return (
      <p className="rounded-xl border bg-card p-6 text-center text-muted-foreground">
        Pickup is not available right now. Please try again later.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <ol className="grid grid-cols-4 rounded-xl border bg-card py-3 text-center text-xs sm:text-sm">
        {STEPS.map((name, index) => (
          <li
            key={name}
            aria-current={index === step ? "step" : undefined}
            className={`flex flex-col items-center gap-1 ${
              index <= step ? "font-medium" : "text-muted-foreground"
            }`}
          >
            <span
              className={`flex size-8 items-center justify-center rounded-full border-2 ${
                index < step
                  ? "border-success bg-success text-success-foreground"
                  : index === step
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input"
              }`}
            >
              {index < step ? <Check className="size-4" /> : index + 1}
            </span>
            {name}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <label
              key={c._id}
              className={`flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border-2 bg-card transition-colors focus-within:ring-3 focus-within:ring-ring/50 ${
                selected.includes(c._id) ? "border-primary" : "border-border hover:border-input"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image} alt={c.name} className="aspect-[4/3] w-full object-cover" />
              <span className="flex items-start justify-between gap-2 p-3">
                <span className="min-w-0">
                  <span className="block font-medium break-words">{c.name}</span>
                  <span className="text-sm text-muted-foreground">৳{c.pricePerKg} per kg</span>
                </span>
                <input
                  type="checkbox"
                  className="mt-1 size-5 shrink-0 accent-primary"
                  checked={selected.includes(c._id)}
                  onChange={() => toggle(c._id)}
                />
              </span>
            </label>
          ))}
        </div>
      )}

      {step === 1 && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {chosen.map((c) => (
            <div key={c._id} className="min-w-0 space-y-3 rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-semibold break-words">{c.name}</h2>
                <span className="text-sm text-muted-foreground">৳{c.pricePerKg} per kg</span>
              </div>
              <FormField
                label="Estimated weight (kg)"
                name={`weight-${c._id}`}
                type="number"
                min="0.1"
                max="1000"
                step="0.1"
                value={detailOf(c._id).weight}
                onChange={(e) => setDetail(c._id, "weight", e.target.value)}
                error={
                  errors[`${c._id}-estimatedWeight`]
                    ? { message: errors[`${c._id}-estimatedWeight`] }
                    : undefined
                }
              />
              <FormField
                label="Description (optional)"
                name={`description-${c._id}`}
                maxLength={300}
                value={detailOf(c._id).description}
                onChange={(e) => setDetail(c._id, "description", e.target.value)}
              />
              <ImageUpload
                label="Waste image (optional)"
                value={detailOf(c._id).image}
                onChange={(url) => setDetail(c._id, "image", url)}
              />
              {detailOf(c._id).image && (
                <Button variant="outline" onClick={() => setDetail(c._id, "image", "")}>
                  Remove image
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {step === 2 && (
        <div className="max-w-2xl space-y-4 rounded-xl border bg-card p-4 sm:p-6">
          <div className="space-y-2">
            <Label htmlFor="areaId">Service area</Label>
            <select
              id="areaId"
              className={FIELD_CLASS}
              value={pickup.areaId}
              onChange={(e) => setField("areaId", e.target.value)}
            >
              <option value="">Select an area</option>
              {areas.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name}, {a.city}
                </option>
              ))}
            </select>
            <ErrorText message={errors.areaId} />
          </div>

          <FormField
            label="Pickup address"
            name="address"
            maxLength={300}
            value={pickup.address}
            onChange={(e) => setField("address", e.target.value)}
            error={errors.address ? { message: errors.address } : undefined}
          />

          <div className="grid items-start gap-4 sm:grid-cols-2">
            <FormField
              label="Preferred date"
              name="preferredDate"
              type="date"
              min={todayInDhaka()}
              value={pickup.preferredDate}
              onChange={(e) => setField("preferredDate", e.target.value)}
              error={errors.preferredDate ? { message: errors.preferredDate } : undefined}
            />

            <div className="space-y-2">
              <Label htmlFor="preferredSlot">Time slot</Label>
              <select
                id="preferredSlot"
                className={FIELD_CLASS}
                value={pickup.preferredSlot}
                onChange={(e) => setField("preferredSlot", e.target.value)}
              >
                <option value="">Select a time slot</option>
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              <ErrorText message={errors.preferredSlot} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="instructions">Additional instructions (optional)</Label>
            <textarea
              id="instructions"
              rows={3}
              maxLength={500}
              className={FIELD_CLASS}
              value={pickup.instructions}
              onChange={(e) => setField("instructions", e.target.value)}
            />
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="max-w-2xl overflow-hidden rounded-xl border bg-card text-sm">
          <ul className="divide-y px-4">
            {chosen.map((c) => (
              <li key={c._id} className="flex flex-wrap justify-between gap-2 py-3">
                <span className="min-w-0 break-words">
                  <span className="font-medium">{c.name}</span>
                  <span className="block text-muted-foreground">
                    {detailOf(c._id).weight} kg × ৳{c.pricePerKg}
                  </span>
                </span>
                <span className="font-medium">
                  ৳{(Number(detailOf(c._id).weight) * c.pricePerKg).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap justify-between gap-2 border-y bg-muted/50 px-4 py-3 text-base font-semibold">
            <span>Estimated fee</span>
            <span className="text-primary">৳{estimate.toFixed(2)}</span>
          </div>
          <div className="space-y-2 p-4">
            <p className="break-words">
              <span className="font-medium">Address: </span>
              {pickup.address}, {area?.name}, {area?.city}
            </p>
            <p>
              <span className="font-medium">Date and time: </span>
              {pickup.preferredDate}, {pickup.preferredSlot}
            </p>
            <p className="text-muted-foreground">
              The final fee is based on the actual weight recorded at collection.
            </p>
          </div>
        </div>
      )}

      <ErrorText message={errors.form} />
      {Object.keys(errors).length > 0 && !errors.form && (
        <ErrorText message="Please fix the errors above" />
      )}

      <div className="flex justify-between gap-3 border-t pt-4">
        <Button variant="outline" size="lg" onClick={goBack} disabled={step === 0 || isSubmitting}>
          Back
        </Button>
        {step < 3 ? (
          <Button size="lg" onClick={goNext}>Next</Button>
        ) : (
          <Button size="lg" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Submitting..." : "Submit request"}
          </Button>
        )}
      </div>
    </div>
  );
}