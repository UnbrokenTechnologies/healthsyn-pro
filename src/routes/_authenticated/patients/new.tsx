import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageHeader } from "@/components/common/PageHeader";
import { PatientForm } from "@/components/patients/PatientForm";
import { PermissionDenied } from "@/components/common/states";
import { useSession } from "@/hooks/useSession";

export const Route = createFileRoute("/_authenticated/patients/new")({
  head: () => ({
    meta: [
      { title: "Register Patient — MediCore" },
      { name: "description", content: "Register a new patient with duplicate detection and offline support." },
      { property: "og:title", content: "Register Patient — MediCore" },
      { property: "og:description", content: "Register a new patient record." },
    ],
  }),
  component: NewPatient,
});

function NewPatient() {
  const { can } = useSession();
  const navigate = useNavigate();
  if (!can("patient.create")) return <PermissionDenied permission="patient.create" />;

  return (
    <>
      <PageHeader title="Register patient" description="A unique patient ID is generated automatically." />
      <div className="rounded-lg border bg-card p-5 shadow-[var(--shadow-card)]">
        <PatientForm
          onCreated={(p) => {
            if (!p.id.includes("-tmp")) void navigate({ to: "/patients" });
          }}
        />
      </div>
    </>
  );
}
