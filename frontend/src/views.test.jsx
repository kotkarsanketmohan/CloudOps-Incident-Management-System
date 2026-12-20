import { it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { Login } from "./Public";
import { Protected, client, User, Wait } from "./ui";
import { Editor, Add } from "./Incidents";
afterEach(() => {
  cleanup();
  client.clear();
});
it("rejects invalid email and missing password", async () => {
  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByText("Sign in"));
  expect((await screen.findAllByRole("alert")).length).toBe(2);
});
it("viewer cannot create incidents", () => {
  render(
    <User.Provider value={{ role: "Viewer" }}>
      <Add />
    </User.Provider>,
  );
  expect(screen.queryByText("New incident")).toBeNull();
});
it("incident form requires a title and service", () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  client.setQueryData(["/users"], []);
  client.setQueryData(["/services"], [{ _id: "s", name: "Identity" }]);
  render(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <Editor close={() => {}} />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  expect(screen.getByLabelText("Title").required).toBe(true);
  expect(screen.getByText("Identity").parentNode.required).toBe(true);
});
it("renders loading and error controls", () => {
  const { rerender } = render(<Wait query={{}} />);
  expect(screen.getByLabelText("Loading")).toBeTruthy();
  rerender(<Wait query={{ isError: true, error: Error("Offline") }} />);
  expect(screen.getByRole("alert").textContent).toContain("Offline");
});

it("redirects unauthenticated visitors to sign in", () => {
  render(
    <MemoryRouter initialEntries={["/team"]}>
      <Routes>
        <Route path="/team" element={<Protected>Secret team</Protected>} />
        <Route path="/login" element={<div>Sign in</div>} />
      </Routes>
    </MemoryRouter>,
  );
  expect(screen.queryByText("Secret team")).toBeNull();
  expect(screen.getByText("Sign in")).toBeTruthy();
});
