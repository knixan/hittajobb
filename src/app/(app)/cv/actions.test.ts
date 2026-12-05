import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  getDocumentProxy: vi.fn(),
  extractText: vi.fn(),
  analyzeCv: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("unpdf", () => ({
  getDocumentProxy: mocks.getDocumentProxy,
  extractText: mocks.extractText,
}));
vi.mock("@/lib/session", () => ({
  getCurrentUserForMutation: mocks.getUser,
}));
vi.mock("@/services/ai/analyze-cv", () => ({
  AiRateLimitError: class extends Error {},
  analyzeCvForUser: mocks.analyzeCv,
}));

import { analyzeCvAction } from "@/app/(app)/cv/actions";

const idle = { status: "idle" as const, message: "", suggestions: [] };

function pdfForm() {
  const pdf = new File(
    [new TextEncoder().encode("%PDF-1.7\nett CV")],
    "cv.pdf",
    { type: "application/pdf" },
  );
  const formData = new FormData();
  formData.set("cv", pdf);
  return formData;
}

describe("CV-analys", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getDocumentProxy.mockResolvedValue({});
    mocks.extractText.mockResolvedValue({
      text: "Fem års erfarenhet av React och TypeScript i Stockholm. ".repeat(
        3,
      ),
    });
    mocks.analyzeCv.mockResolvedValue({ profiles: [] });
  });

  it("läser inte in filen när användaren inte är inloggad", async () => {
    mocks.getUser.mockResolvedValue(null);

    const result = await analyzeCvAction(idle, pdfForm());

    expect(result.status).toBe("error");
    expect(result.message).toContain("inloggad");
    expect(mocks.getDocumentProxy).not.toHaveBeenCalled();
    expect(mocks.analyzeCv).not.toHaveBeenCalled();
  });

  it("analyserar CV:t med den inloggades id", async () => {
    mocks.getUser.mockResolvedValue({ id: "user-1" });

    const result = await analyzeCvAction(idle, pdfForm());

    expect(result.status).toBe("success");
    expect(mocks.analyzeCv).toHaveBeenCalledWith(
      "user-1",
      expect.stringContaining("React"),
    );
  });
});
