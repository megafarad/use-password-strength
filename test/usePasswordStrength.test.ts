import { describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

// 1) Mock language packs (these are dynamically imported in the hook)
vi.mock("@zxcvbn-ts/language-common", () => ({
    dictionary: { common: "x" },
    adjacencyGraphs: { graph: "x" },
}));

vi.mock("@zxcvbn-ts/language-en", () => ({
    dictionary: { english: "y" },
    translations: { warning: "warn" },
}));

// 2) Mock pwned matcher factory (avoid fetch/network)
vi.mock("@zxcvbn-ts/matcher-pwned", () => ({
    matcherPwnedFactory: vi.fn(() => vi.fn()),
}));

// 3) Mock zxcvbn core: capture setOptions/addMatcher and stub zxcvbnAsync result
const zxcvbnAsyncMock = vi.fn(async (_password: string) => ({
    score: 3,
    feedback: {},
}));

vi.mock("@zxcvbn-ts/core", () => ({
    zxcvbnAsync: (password: string) => zxcvbnAsyncMock(password),
    zxcvbnOptions: {
        addMatcher: vi.fn(),
        setOptions: vi.fn(),
    },
}));

// Import after mocks so the module under test sees them
import { usePasswordStrength } from "../src";

describe("usePasswordStrength", () => {
    it("returns undefined initially, then returns a zxcvbn result", async () => {
        const { result, rerender } = renderHook(({ pw }) => usePasswordStrength(pw), {
            initialProps: { pw: "hello" },
        });

        // First render: async initialization hasn't completed yet.
        expect(result.current).toBeUndefined();

        // After options load, it will compute strength on the next effect pass.
        // Trigger another render to ensure effects run with the current password.
        rerender({ pw: "hello" });

        await waitFor(() => {
            expect(result.current).toBeDefined();
            expect(result.current?.score).toBe(3);
        });
    });

    it("recomputes when password changes", async () => {
        const { result, rerender } = renderHook(({ pw }) => usePasswordStrength(pw), {
            initialProps: { pw: "first" },
        });

        rerender({ pw: "first" });

        await waitFor(() => expect(result.current).toBeDefined());

        zxcvbnAsyncMock.mockClear();

        rerender({ pw: "second" });

        await waitFor(() => {
            expect(zxcvbnAsyncMock).toHaveBeenCalledWith("second");
        });
    });
});
