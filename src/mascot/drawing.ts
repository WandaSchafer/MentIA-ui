/*
 * Dibujo de Minti, la mascota. Traído sin cambios de la landing (minti.js, versión 2 de Minti-demo).
 * Las poses se eligen con el atributo data-pose del contenedor (ver src/styles/mascot.css).
 */
const ojoIzquierdo = "M515 488 C590 486 629 546 642 604 C659 680 613 754 521 755 C444 757 388 704 392 615 C394 543 445 491 515 488Z";
const ojoDerecho = "M900 390 C962 389 1001 449 1011 504 C1030 577 995 650 923 654 C854 654 801 601 803 507 C802 440 839 395 900 390Z";

function dibujarOjo(
  id: string,
  lado: "izquierdo" | "derecho",
  contorno: string,
  x: number,
  y: number,
  arco: string,
  relajado: string,
) {
  const ancho = lado === "izquierdo" ? 72 : 65;
  const parpado = lado === "izquierdo"
    ? "M355 388H683V700Q525 818 355 782Z"
    : "M775 282H1049V608Q914 708 775 685Z";
  const parpadoInferior = lado === "izquierdo"
    ? "M355 748Q514 793 683 713V850H355Z"
    : "M775 658Q912 701 1049 620V754H775Z";
  return `<g class="minti-ojo minti-ojo--${lado}" clip-path="url(#${id}-ojo-${lado})">
    <path d="${contorno}" fill="url(#${id}-blanco)" />
    <g transform="translate(${x} ${y})">
      <g class="minti-pupila">
        <ellipse rx="${ancho}" ry="83" transform="rotate(-15)" fill="url(#${id}-pupila)" />
        <ellipse cx="-22" cy="-34" rx="15" ry="17" transform="rotate(-15 -22 -34)" fill="#f4fff9" />
        <ellipse cx="22" cy="32" rx="5" ry="6" fill="#4b8a80" opacity=".42" />
      </g>
    </g>
    <path class="minti-parpado" d="${parpado}" fill="url(#${id}-piel-${lado})" />
    <path class="minti-parpado-inferior" d="${parpadoInferior}" fill="url(#${id}-piel-${lado})" />
    <path class="minti-ojo-cerrado minti-ojo-cerrado--feliz" d="${arco}" />
    <path class="minti-ojo-cerrado minti-ojo-cerrado--relajado" d="${relajado}" />
  </g>`;
}

/** SVG del pulpito: cuerpo (imagen base) con ojos, párpados, expresiones y patita dibujados encima. */
export function dibujarMinti(id: string, imagen: string) {
  return `<svg class="minti-personaje" viewBox="0 0 1254 1254" width="640" height="640" aria-hidden="true">
    <defs>
      <clipPath id="${id}-ojo-izquierdo"><path d="${ojoIzquierdo}" /></clipPath>
      <clipPath id="${id}-ojo-derecho"><path d="${ojoDerecho}" /></clipPath>
      <clipPath id="${id}-cuerpo">
        <path d="M0 0H1254V850H1050Q1030 874 1007 890C996 926 1027 965 1044 995C1069 1041 1074 1081 1049 1125L1254 1230V1254H0Z" />
      </clipPath>
      <radialGradient id="${id}-blanco" cx=".41" cy=".28" r=".77">
        <stop stop-color="#fffdf1" /><stop offset=".77" stop-color="#ece5d5" /><stop offset="1" stop-color="#b9c7b1" />
      </radialGradient>
      <radialGradient id="${id}-pupila" cx=".57" cy=".64" r=".64">
        <stop stop-color="#145c55" /><stop offset=".68" stop-color="#063a39" /><stop offset="1" stop-color="#082c29" />
      </radialGradient>
      <linearGradient id="${id}-piel-izquierdo" x1=".25" y1="0" x2=".67" y2="1">
        <stop stop-color="#97e5c3" /><stop offset=".65" stop-color="#8bdbb9" /><stop offset="1" stop-color="#75c9a7" />
      </linearGradient>
      <linearGradient id="${id}-piel-derecho" x1=".25" y1="0" x2=".67" y2="1">
        <stop stop-color="#9ce9cc" /><stop offset=".65" stop-color="#90e0be" /><stop offset="1" stop-color="#82cfae" />
      </linearGradient>
      <radialGradient id="${id}-brazo" cx=".44" cy=".28" r=".81">
        <stop stop-color="#a1ead0" /><stop offset=".46" stop-color="#85d5b5" /><stop offset=".83" stop-color="#5baa8d" /><stop offset="1" stop-color="#43866e" />
      </radialGradient>
      <radialGradient id="${id}-borrar-boca">
        <stop stop-color="#8cdcb9" /><stop offset=".76" stop-color="#8cdcb9" /><stop offset="1" stop-color="#8cdcb9" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="${id}-borrar-ceja-i">
        <stop stop-color="#93e0c1" /><stop offset=".77" stop-color="#93e0c1" /><stop offset="1" stop-color="#93e0c1" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="${id}-borrar-ceja-d">
        <stop stop-color="#9ae9c9" /><stop offset=".77" stop-color="#9ae9c9" /><stop offset="1" stop-color="#9ae9c9" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="${id}-ceja-enojada" x2="0" y2="1">
        <stop stop-color="#508d72" /><stop offset="1" stop-color="#326d58" />
      </linearGradient>
      <clipPath id="${id}-boca-feliz">
        <path d="M703 681Q751 696 798 647C809 671 781 734 749 736C724 735 709 708 703 681Z" />
      </clipPath>
    </defs>
    <path class="minti-patita" fill="url(#${id}-brazo)" d="M892 927C950 884 984 858 1026 798C1065 743 1113 706 1161 714C1217 724 1241 777 1213 830C1179 893 1117 951 1053 990C991 1024 929 996 892 927Z" />
    <image class="minti-cuerpo" href="${imagen}" width="1254" height="1254" style="--minti-recorte: url(#${id}-cuerpo)" />
    ${dibujarOjo(id, "izquierdo", ojoIzquierdo, 524, 611, "M445 632Q509 552 583 604", "M446 631Q518 660 584 603")}
    ${dibujarOjo(id, "derecho", ojoDerecho, 910, 512, "M845 527Q893 456 965 501", "M848 523Q912 550 965 495")}
    <g class="minti-correccion">
      <ellipse cx="748" cy="670" rx="96" ry="47" transform="rotate(-23 748 670)" fill="url(#${id}-borrar-boca)" />
      <ellipse cx="384" cy="451" rx="17" ry="20" fill="url(#${id}-borrar-ceja-i)" />
      <ellipse cx="417" cy="425" rx="59" ry="30" transform="rotate(-47 417 425)" fill="url(#${id}-borrar-ceja-i)" />
      <ellipse cx="877" cy="299" rx="66" ry="31" transform="rotate(15 877 299)" fill="url(#${id}-borrar-ceja-d)" />
    </g>
    <g class="minti-expresion minti-expresion--feliz">
      <path class="minti-cejas" d="M376 435Q397 381 444 376M838 278Q881 250 919 286" />
      <g class="minti-sonrisa">
        <path d="M703 681Q751 696 798 647C809 671 781 734 749 736C724 735 709 708 703 681Z" fill="#17483d" stroke="#346e59" stroke-width="4" />
        <ellipse cx="756" cy="730" rx="32" ry="16" transform="rotate(-13 756 730)" fill="#F08C96" clip-path="url(#${id}-boca-feliz)" />
      </g>
    </g>
    <g class="minti-expresion minti-expresion--triste">
      <path class="minti-cejas" d="M380 437Q422 437 451 397M839 281Q876 311 924 322" />
      <path class="minti-boca-linea" d="M712 710Q743 671 778 697" />
    </g>
    <g class="minti-expresion minti-expresion--sorprendido">
      <path class="minti-cejas" d="M379 421Q408 370 450 379M839 268Q876 242 917 273" />
      <path d="M713 679C737 684 765 671 786 655C795 648 798 660 795 674C789 700 771 724 750 727C728 730 714 709 709 689C708 684 709 680 713 679Z" fill="#17483d" stroke="#346e59" stroke-width="4" />
      <path d="M729 715C737 706 755 701 772 705C765 716 757 722 749 723C741 725 735 721 729 715Z" fill="#F08C96" />
    </g>
    <g class="minti-expresion minti-expresion--enojado">
      <ellipse cx="450" cy="395" rx="19" ry="15" fill="url(#${id}-borrar-ceja-i)" />
      <ellipse cx="830" cy="307" rx="15" ry="14" fill="url(#${id}-borrar-ceja-d)" />
      <ellipse cx="922" cy="322" rx="15" ry="12" fill="url(#${id}-borrar-ceja-d)" />
      <path fill="url(#${id}-ceja-enojada)" d="M383 418C400 406 431 412 454 433C458 437 455 443 450 441C430 430 408 423 387 426C382 427 380 421 383 418Z" />
      <path fill="url(#${id}-ceja-enojada)" d="M834 323C848 303 874 287 902 283C909 282 912 288 906 291C882 299 860 313 842 330C838 334 831 328 834 323Z" />
      <path class="minti-boca-linea" d="M715 707Q744 679 774 695" />
    </g>
    <g class="minti-expresion minti-expresion--dormido">
      <path class="minti-cejas" d="M384 432Q412 412 445 419M840 291Q879 282 912 301" />
      <ellipse cx="749" cy="695" rx="18" ry="11" transform="rotate(-10 749 695)" fill="#386e5d" />
    </g>
    <g class="minti-destellos" fill="none" stroke-linecap="round" stroke-width="14">
      <path d="M244 290L197 249M271 254L248 201M211 332L152 313" stroke="#c7924d" />
      <path d="M1039 234L1062 183M1073 264L1124 229M1090 304L1144 298" stroke="#9273bf" />
    </g>
  </svg>`;
}
