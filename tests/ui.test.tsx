import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { ActionRow, Button, CheckTile, Chip, IconButton, Panel, ProgressBar, ProgressRing, Segmented, Stat, Tabs, TextField, Title } from "../src/ui";

describe("componentes base", () => {
  it("Button es principal por defecto y no envía formularios salvo que se pida", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Empezar</Button>);
    const button = screen.getByRole("button", { name: "Empezar" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveAttribute("data-variant", "primary");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("Button deshabilitado no responde", async () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick} variant="secondary">Seguir</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Seguir" }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("Chip con label se lee completo y oculta el número suelto", () => {
    render(<Chip label="Racha de 12 días">12</Chip>);
    expect(screen.getByText("Racha de 12 días")).toHaveClass("sr-only");
    expect(screen.getByText("12")).toHaveAttribute("aria-hidden", "true");
  });

  it("ProgressBar limita el valor y expone los datos accesibles", () => {
    const { rerender } = render(<ProgressBar label="XP" value={160} max={300} valueText="160 de 300 XP" />);
    const bar = screen.getByRole("progressbar", { name: "XP" });
    expect(bar).toHaveAttribute("aria-valuenow", "160");
    expect(bar).toHaveAttribute("aria-valuetext", "160 de 300 XP");
    expect((bar.firstChild as HTMLElement).style.width).toBe(`${(160 / 300) * 100}%`);

    rerender(<ProgressBar label="XP" value={500} max={300} />);
    expect(bar).toHaveAttribute("aria-valuenow", "300");
    rerender(<ProgressBar label="XP" value={-4} max={0} />);
    expect(bar).toHaveAttribute("aria-valuenow", "0");
  });

  it("Tabs cambia con clic y con flechas, y solo la activa entra en el orden de tabulación", async () => {
    function Demo() {
      const [value, setValue] = useState<"a" | "b" | "c">("a");
      return <Tabs label="Período" value={value} onChange={setValue} options={[{ value: "a", label: "Semana" }, { value: "b", label: "Mes" }, { value: "c", label: "Total" }]} />;
    }
    render(<Demo />);
    const tabs = screen.getAllByRole("tab");
    expect(screen.getByRole("tablist", { name: "Período" })).toBeInTheDocument();
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1]);

    await userEvent.click(tabs[1]);
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");

    await userEvent.keyboard("{ArrowRight}");
    expect(tabs[2]).toHaveAttribute("aria-selected", "true");
    expect(tabs[2]).toHaveFocus();

    await userEvent.keyboard("{ArrowRight}");
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");

    await userEvent.keyboard("{End}");
    expect(tabs[2]).toHaveAttribute("aria-selected", "true");
  });

  it("TextField asocia etiqueta, ayuda y error", () => {
    render(<TextField label="Usuario" hint="No uses tu nombre real." error="Ya existe." />);
    const input = screen.getByLabelText("Usuario");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("No uses tu nombre real. Ya existe.");
    expect(screen.getByRole("alert")).toHaveTextContent("Ya existe.");
  });

  it("TextField sin error no se marca como inválido", () => {
    render(<TextField label="Alias" />);
    expect(screen.getByLabelText("Alias")).not.toHaveAttribute("aria-invalid");
    expect(screen.getByLabelText("Alias")).not.toHaveAttribute("aria-describedby");
  });

  it("Title y Panel usan la etiqueta pedida", () => {
    render(
      <Panel as="section" aria-label="Resumen" tone="sunken" size="md">
        <Title level={1}>Hola</Title>
      </Panel>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Hola" })).toHaveAttribute("data-level", "1");
    const region = screen.getByRole("region", { name: "Resumen" });
    expect(region).toHaveAttribute("data-tone", "sunken");
    expect(region).toHaveAttribute("data-size", "md");
  });
});

describe("componentes de las referencias", () => {
  it("IconButton exige nombre accesible y oculta el ícono", async () => {
    const onClick = vi.fn();
    render(<IconButton label="Ajustes" icon={<svg data-testid="icono" />} onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Ajustes" });
    expect(screen.getByTestId("icono").parentElement).toHaveAttribute("aria-hidden", "true");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("ProgressRing redondea, limita y muestra el porcentaje", () => {
    const { rerender } = render(<ProgressRing value={66.4} label="Meta del día" />);
    const ring = screen.getByRole("progressbar", { name: "Meta del día" });
    expect(ring).toHaveAttribute("aria-valuenow", "66");
    expect(ring).toHaveTextContent("66%");
    rerender(<ProgressRing value={140} label="Meta del día" />);
    expect(ring).toHaveAttribute("aria-valuenow", "100");
  });

  it("Stat muestra número, unidad y etiqueta", () => {
    render(<Stat value="2" unit="/3" label="sesiones hechas" />);
    expect(screen.getByText("sesiones hechas")).toBeInTheDocument();
    expect(screen.getByText("/3")).toHaveClass("ui-stat-unit");
  });

  it("ActionRow es un solo botón con título y etiquetas", async () => {
    const onClick = vi.fn();
    render(<ActionRow title="Secuencia inversa" meta={["Memoria de trabajo", "3 min"]} onClick={onClick} />);
    const row = screen.getByRole("button", { name: /Secuencia inversa/ });
    expect(row).toHaveTextContent("3 min");
    await userEvent.click(row);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("Button con ícono final lo deja fuera del nombre accesible", () => {
    render(<Button trailing={<svg />}>Ingresar</Button>);
    expect(screen.getByRole("button", { name: "Ingresar" })).toHaveAttribute("data-trailing", "true");
  });

  it("Segmented es un grupo de radios con leyenda y cambia la opción", async () => {
    function Demo() {
      const [value, setValue] = useState<"a" | "b">("a");
      return <Segmented label="Rango" options={["a", "b"] as const} value={value} onChange={setValue} />;
    }
    render(<Demo />);
    expect(screen.getByRole("group", { name: "Rango" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "a" })).toBeChecked();
    await userEvent.click(screen.getByRole("radio", { name: "b" }));
    expect(screen.getByRole("radio", { name: "b" })).toBeChecked();
  });

  it("CheckTile es una casilla nativa con su título como nombre", async () => {
    const onChange = vi.fn();
    render(<CheckTile title="Memoria" description="Secuencias" checked={false} onChange={onChange} />);
    await userEvent.click(screen.getByRole("checkbox", { name: /Memoria/ }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
