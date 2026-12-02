import { render, screen, fireEvent } from "@testing-library/react";
import Cover from "./Cover.jsx";

test("without a source it shows initials and no image", () => {
  const { container } = render(<Cover src={null} name="aespa" size={48} />);
  expect(screen.getByText("A")).toBeInTheDocument();
  expect(container.querySelector("img")).toBeNull();
});

test("a broken image falls back to initials", () => {
  const { container } = render(<Cover src="https://x/broken.jpg" name="Gracie Abrams" size={48} />);
  fireEvent.error(container.querySelector("img"));
  expect(container.querySelector("img")).toBeNull();
  expect(screen.getByText("GA")).toBeInTheDocument();
});

test("with a source it renders a lazy image with empty alt", () => {
  const { container } = render(<Cover src="https://x/ok.jpg" name="aespa" size={48} />);
  const img = container.querySelector("img");
  expect(img).toHaveAttribute("src", "https://x/ok.jpg");
  expect(img).toHaveAttribute("loading", "lazy");
  expect(img).toHaveAttribute("alt", "");
});
