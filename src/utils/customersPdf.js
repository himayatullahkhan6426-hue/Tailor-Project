import { jsPDF } from "jspdf";

function formatDisplayDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function generateCustomersPdf({ customers = [], unitLabel = "Inches" }) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (neededHeight) => {
    if (y + neededHeight > pageHeight - 16) {
      doc.addPage();
      y = margin;
    }
  };

  // Document header
  doc.setFillColor(118, 83, 214);
  doc.roundedRect(margin, y, contentWidth, 22, 3, 3, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("Tailor Desk", margin + 6, y + 9);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Customers & Measurements Report", margin + 6, y + 16);

  const generatedAt = formatDisplayDate(new Date().toISOString());
  doc.setFontSize(9);
  doc.text(`Generated: ${generatedAt}`, pageWidth - margin - 6, y + 9, {
    align: "right",
  });
  doc.text(
    `Total Customers: ${customers.length}`,
    pageWidth - margin - 6,
    y + 16,
    { align: "right" }
  );

  y += 29;

  if (customers.length === 0) {
    doc.setTextColor(120, 124, 140);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text("No customers found.", margin, y + 8);
  } else {
    customers.forEach((customer, index) => {
      const profiles = customer.profiles || [];
      ensureSpace(30);

      // Customer header bar
      doc.setFillColor(244, 240, 255);
      doc.setDrawColor(216, 204, 255);
      doc.roundedRect(margin, y, contentWidth, 16, 2, 2, "FD");

      doc.setTextColor(32, 36, 58);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11.5);
      doc.text(`${index + 1}. ${customer.name || "Unnamed Customer"}`, margin + 4, y + 6.5);

      doc.setTextColor(96, 99, 118);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.8);
      const contactLine = `Phone: ${customer.phone || "No phone"}   |   Address: ${
        customer.address || "No address added"
      }`;
      const truncatedContact =
        doc.splitTextToSize(contactLine, contentWidth - 8)[0] || contactLine;
      doc.text(truncatedContact, margin + 4, y + 12.2);

      y += 20;

      if (profiles.length === 0) {
        ensureSpace(10);
        doc.setTextColor(135, 139, 154);
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.text("No measurements saved for this customer.", margin + 4, y + 4);
        y += 10;
      } else {
        profiles.forEach((profile) => {
          const entries = Object.entries(profile.measurements || {});
          const cols = 3;
          const colGap = 3;
          const cellWidth = (contentWidth - 8 - colGap * (cols - 1)) / cols;
          const cellHeight = 10;
          const rows = Math.max(1, Math.ceil(entries.length / cols));
          const blockHeight = 10 + rows * (cellHeight + 2.5) + 3;

          ensureSpace(Math.min(blockHeight, 40));

          // Garment title
          doc.setTextColor(118, 83, 214);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9.5);
          const garmentLabel = profile.garmentName || "Garment";
          doc.text(garmentLabel, margin + 4, y + 4.5);

          const savedDate = formatDisplayDate(
            profile.updatedAt || profile.createdAt || profile.date
          );
          doc.setTextColor(135, 139, 154);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8);
          doc.text(`Saved: ${savedDate} (${unitLabel})`, pageWidth - margin - 4, y + 4.5, {
            align: "right",
          });

          y += 7;

          if (entries.length === 0) {
            doc.setTextColor(135, 139, 154);
            doc.setFont("helvetica", "italic");
            doc.setFontSize(8.5);
            doc.text("No measurement values recorded.", margin + 4, y + 4);
            y += 9;
          } else {
            entries.forEach(([name, value], entryIndex) => {
              const col = entryIndex % cols;
              if (col === 0 && entryIndex > 0) {
                y += cellHeight + 2.5;
                ensureSpace(cellHeight + 4);
              }

              const x = margin + 4 + col * (cellWidth + colGap);

              doc.setFillColor(250, 249, 253);
              doc.setDrawColor(232, 229, 242);
              doc.roundedRect(x, y, cellWidth, cellHeight, 1.5, 1.5, "FD");

              doc.setTextColor(115, 118, 136);
              doc.setFont("helvetica", "normal");
              doc.setFontSize(7.5);
              doc.text(String(name), x + 2.5, y + 3.8);

              doc.setTextColor(32, 36, 58);
              doc.setFont("helvetica", "bold");
              doc.setFontSize(9.5);
              doc.text(String(value ?? "—"), x + 2.5, y + 8);
            });

            y += cellHeight + 6;
          }
        });
      }

      y += 4;
    });
  }

  // Page numbers
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setTextColor(145, 148, 165);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(
      `Page ${i} of ${totalPages}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: "center" }
    );
  }

  const fileDate = new Date().toISOString().slice(0, 10);
  doc.save(`TailorDesk-Customers-Measurements-${fileDate}.pdf`);
}
