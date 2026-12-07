"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Eraser, Printer } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { COLLEGE_LOGO, COLLEGE_NAME } from "@/lib/branding";
import { errMsg } from "@/lib/api";
import { todayLocal } from "@/lib/date";
import { useAuth } from "@/lib/permissions";
import { useLogTc } from "@/lib/queries";

/**
 * Transfer cum Conduct Certificate.
 *
 * Every field is typed in by the office for each certificate — nothing is
 * read from the student record and nothing is stored. Printing (or "Save as
 * PDF" from the print dialog) first logs a `generate-tc` audit entry naming
 * the TC no., reg. no. and student; if that fails, nothing prints, so every
 * certificate that leaves the office is in the log.
 */

type TcForm = {
  tcNo: string;
  umisNo: string;
  regNo: string;
  admnNo: string;
  studentName: string;
  guardianName: string;
  dateOfBirth: string;
  emisNo: string;
  gender: string;
  nationality: string;
  religionCommunity: string;
  admission: string;
  leavingClass: string;
  part1: string;
  part2: string;
  part3: string;
  dateOfLeaving: string;
  qualifiesHigher: string;
  feesPaid: string;
  conduct: string;
  reasonLeaving: string;
  issueDate: string;
};

/** YYYY-MM-DD → DD.MM.YYYY, the format the college's certificates use. */
const dotted = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
};

const initialForm = (): TcForm => ({
  tcNo: "",
  umisNo: "",
  regNo: "",
  admnNo: "",
  studentName: "",
  guardianName: "",
  dateOfBirth: "",
  emisNo: "",
  gender: "",
  nationality: "Indian",
  religionCommunity: "Refer Community Certificate",
  admission: "",
  leavingClass: "",
  part1: "",
  part2: "",
  part3: "",
  dateOfLeaving: "",
  qualifiesHigher: "Refer the Marksheet",
  feesPaid: "Yes",
  conduct: "Good",
  reasonLeaving: "Completed the course of study",
  issueDate: dotted(todayLocal()),
});

type FieldDef = { key: keyof TcForm; label: string; placeholder?: string };

const HEADER_FIELDS: FieldDef[] = [
  { key: "tcNo", label: "TC No.", placeholder: "8839" },
  { key: "umisNo", label: "UMIS No.", placeholder: "9001933802" },
  { key: "regNo", label: "Reg. No.", placeholder: "P22115103" },
  { key: "admnNo", label: "Admn. No.", placeholder: "5270" },
];

const BODY_FIELDS: FieldDef[] = [
  { key: "studentName", label: "1. Name of the Student" },
  { key: "guardianName", label: "2. Name of the Parent/Guardian" },
  { key: "dateOfBirth", label: "3. Date of Birth", placeholder: "10.08.2001" },
  { key: "emisNo", label: "4. Emis No" },
  { key: "gender", label: "5. Gender", placeholder: "Female" },
  { key: "nationality", label: "6. Nationality" },
  { key: "religionCommunity", label: "7. Religion and Community" },
  {
    key: "admission",
    label: "8. Date of Admission and class in which admitted",
    placeholder: "12.07.2022 - COMMERCE - FIRST YEAR",
  },
  {
    key: "leavingClass",
    label: "9. Class in which the Student was studying at the time of leaving the College",
    placeholder: "2024, MASTER OF COMMERCE - THIRD YEAR",
  },
];

const SUBJECT_FIELDS: FieldDef[] = [
  { key: "part1", label: "Part I", placeholder: "-" },
  { key: "part2", label: "Part II", placeholder: "-" },
  { key: "part3", label: "Part III", placeholder: "COMMERCE" },
];

const TAIL_FIELDS: FieldDef[] = [
  { key: "dateOfLeaving", label: "11. Date of Leaving", placeholder: "21.09.2026" },
  {
    key: "qualifiesHigher",
    label: "12. Whether the student qualifies for promotion to higher studies",
  },
  {
    key: "feesPaid",
    label: "13. Whether the student has paid all fees/dues to the College",
  },
  { key: "conduct", label: "14. Student's Conduct and Character" },
  { key: "reasonLeaving", label: "15. Reason for leaving the College" },
];

export default function TcPage() {
  const { can } = useAuth();
  const logTc = useLogTc();
  const [form, setForm] = useState<TcForm>(initialForm);

  const set = (key: keyof TcForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handlePrint = async () => {
    try {
      await logTc.mutateAsync({
        tcNo: form.tcNo,
        regNo: form.regNo,
        studentName: form.studentName,
      });
    } catch (err) {
      toast.error(errMsg(err));
      return;
    }
    toast.success("TC logged — choose “Save as PDF” to download");
    window.print();
  };

  if (!can.manageAcademics) {
    return (
      <p className="text-sm text-muted-foreground">
        Only the administrator and principal can issue transfer certificates.
      </p>
    );
  }

  const field = (f: FieldDef) => (
    <div key={f.key} className="grid gap-1.5">
      <Label htmlFor={`tc-${f.key}`} className="text-xs leading-snug">
        {f.label}
      </Label>
      <Input
        id={`tc-${f.key}`}
        value={form[f.key]}
        onChange={set(f.key)}
        placeholder={f.placeholder}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <style>{PRINT_CSS}</style>

      <div data-print-hide>
        <PageHeader
          title="Download TC"
          description="Transfer cum Conduct Certificate — fill in the fields (any may be left blank), then print or save as PDF. Every certificate is recorded in the audit log."
          action={
            <>
              <Button variant="outline" onClick={() => setForm(initialForm())}>
                <Eraser /> Clear
              </Button>
              <Button onClick={handlePrint} loading={logTc.isPending}>
                <Printer /> Print / Download PDF
              </Button>
            </>
          }
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <Card data-print-hide className="h-fit">
          <CardHeader>
            <CardTitle>Certificate details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-3">{HEADER_FIELDS.map(field)}</div>
            <div className="grid gap-3">{BODY_FIELDS.map(field)}</div>
            <div className="grid gap-3">
              <p className="text-xs font-medium">10. Subjects studied</p>
              <div className="grid grid-cols-3 gap-3">{SUBJECT_FIELDS.map(field)}</div>
            </div>
            <div className="grid gap-3">{TAIL_FIELDS.map(field)}</div>
            {field({ key: "issueDate", label: "Date (of issue)" })}
          </CardContent>
        </Card>

        <Preview form={form} />
      </div>

      {/* What actually prints: a copy mounted straight on <body>, so the app
          shell (sidebar, padding, min-height, toasts) can be removed from the
          print entirely instead of leaving blank space behind. */}
      {typeof document !== "undefined" &&
        createPortal(
          <div className="tc-print-root">
            <Certificate form={form} />
          </div>,
          document.body,
        )}
    </div>
  );
}

/** A4 width in CSS pixels (210mm at 96dpi). */
const SHEET_PX = (210 / 25.4) * 96;

/**
 * On-screen preview: the certificate on an A4 sheet, zoomed down to fit the
 * column (the sheet is wider than the space beside the form). Screen only —
 * printing uses the unscaled copy on <body>.
 */
function Preview({ form }: { form: TcForm }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(([entry]) =>
      setScale(Math.min(1, entry.contentRect.width / SHEET_PX)),
    );
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={boxRef} className="min-w-0">
      <div
        style={{ zoom: scale }}
        className="mx-auto h-[297mm] w-[210mm] bg-white p-[10mm] shadow-sm ring-1 ring-border"
      >
        <Certificate form={form} />
      </div>
    </div>
  );
}

/**
 * One sheet at the browser's default print settings. The certificate is laid
 * out at a fixed 255mm tall, which fits both A4 (277mm inside 10mm margins)
 * and US Letter (259mm) — so it never spills onto a second page, whichever
 * paper the printer defaults to.
 */
const PRINT_CSS = `
.tc-print-root { display: none; }
@media print {
  @page { size: A4; margin: 10mm; }
  body > *:not(.tc-print-root) { display: none !important; }
  .tc-print-root { display: block !important; }
  html, body { background: #fff !important; }
}
`;

function Certificate({ form }: { form: TcForm }) {
  const row = (label: string, value: string, indent = false) => (
    <div className="grid grid-cols-[47%_1fr] gap-x-[4mm] py-[1mm]" key={label}>
      <div className={indent ? "pl-[40%]" : undefined}>{label}</div>
      <div className="font-medium uppercase">: {value}</div>
    </div>
  );

  return (
    <div className="flex h-[255mm] flex-col font-serif text-[11pt] leading-[1.3] text-black">
      <header className="relative text-center">
        {/* Crest in the top corner. `priority` loads it eagerly — the print
            copy is display:none on screen, where a lazy image never loads. */}
        <div className="absolute left-0 top-0 size-[24mm]">
          <Image
            src={COLLEGE_LOGO}
            alt={`${COLLEGE_NAME} crest`}
            fill
            sizes="96px"
            className="object-contain"
            priority
          />
        </div>
        <div className="px-[26mm]">
          <h2 className="text-[19pt] leading-tight tracking-wide">{COLLEGE_NAME}</h2>
          <p className="mt-[1.5mm] text-[10.5pt]">2(f) Status of the UGC ACT, 1956</p>
          <p className="text-[10.5pt]">
            (Affiliated to Bharathidasan University, Tiruchirappalli)
          </p>
          <p className="text-[10.5pt]">
            Perumanadu, Pudukkottai Dt. - 622 104, Ph :04322 - 236 888
          </p>
        </div>
        <h3 className="mt-[5mm] text-[16pt] font-bold tracking-wide">
          TRANSFER CUM CONDUCT CERTIFICATE
        </h3>
      </header>

      <div className="mt-[6mm] flex justify-between gap-[6mm] font-bold">
        <div className="space-y-[1mm]">
          <p>TC. No. {form.tcNo}</p>
          <p>Umis No: {form.umisNo}</p>
        </div>
        <div className="space-y-[1mm]">
          <p>Reg. No.: {form.regNo}</p>
          <p>Admn. No.: {form.admnNo}</p>
        </div>
      </div>

      <div className="mt-[4mm] px-[3mm]">
        {BODY_FIELDS.map((f) => row(f.label, form[f.key]))}
        <div className="py-[1mm]">10. Subjects studied</div>
        {SUBJECT_FIELDS.map((f) => row(f.label, form[f.key], true))}
        {TAIL_FIELDS.map((f) => row(f.label, form[f.key]))}
      </div>

      {/* mt-auto pins the signature line to the foot of the sheet. */}
      <div className="mt-auto flex items-end justify-between gap-[6mm] pt-[12mm] font-bold">
        <p>Date: {form.issueDate}</p>
        <p>Signature of the Principal with Seal</p>
      </div>
    </div>
  );
}
