import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { Mascot, type MascotHandle } from "../src/mascot";
import { resultReaction } from "../src/screens/FlowScreens";

describe("Mascot", () => {
  it("dibuja el pulpito oculto para lectores de pantalla", () => {
    const { container } = render(<Mascot />);
    const host = container.querySelector(".mascot");
    expect(host).toHaveAttribute("aria-hidden", "true");
    expect(host).toHaveClass("minti");
    expect(host?.querySelector("svg.minti-personaje")).not.toBeNull();
  });

  it("usa ids propios en cada mascota para no mezclar los recortes", () => {
    const { container } = render(
      <>
        <Mascot />
        <Mascot />
      </>,
    );
    const ids = Array.from(container.querySelectorAll("clipPath")).map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("expone las reacciones y limpia el dibujo al desmontar", () => {
    const ref = createRef<MascotHandle>();
    const { container, unmount } = render(<Mascot ref={ref} greeting="ninguna" />);
    expect(() => {
      ref.current?.feliz();
      ref.current?.triste();
      ref.current?.saludar();
      ref.current?.sorprendido();
      ref.current?.dormir();
      ref.current?.despertar();
      ref.current?.mirar(null);
    }).not.toThrow();
    const host = container.querySelector(".mascot");
    unmount();
    expect(host?.innerHTML).toBe("");
  });
});

describe("resultReaction", () => {
  it("festeja con buena precisión, subida de nivel o logro, y si no saluda", () => {
    expect(resultReaction({ accuracy: 0.8 })).toBe("feliz");
    expect(resultReaction({ accuracy: 0.3 })).toBe("saludar");
    expect(resultReaction({ accuracy: 0.3, gamification: { leveledUp: true, unlockedAchievements: [] } })).toBe("feliz");
    expect(resultReaction({ accuracy: 0.3, gamification: { leveledUp: false, unlockedAchievements: [{}] } })).toBe("feliz");
  });
});
