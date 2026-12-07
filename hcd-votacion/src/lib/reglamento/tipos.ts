/**
 * Tipos del reglamento. Todo lo que en la práctica legislativa admite variantes
 * se modela como opción configurable: el sistema no presupone un reglamento
 * interno en particular. Ver README, sección "Reglamento configurable".
 */

export type Opcion = "afirmativo" | "negativo" | "abstencion";

/** Sobre qué se calcula una mayoría calificada. */
export type BaseCalculo = "presentes" | "total";

export type TipoMayoria = "simple" | "absoluta" | "dos_tercios" | "tres_cuartos";

export interface ReglaMayoria {
  tipo: TipoMayoria;
  /** Ignorado para la mayoría simple, que siempre compara afirmativos contra negativos. */
  base: BaseCalculo;
}

export type TipoExpediente = "ordenanza" | "decreto" | "resolucion" | "comunicacion";

export type TipoMocion =
  | "de_orden"
  | "de_preferencia"
  | "sobre_tablas"
  | "vuelta_a_comision"
  | "apartamiento_reglamento"
  | "autorizacion_abstencion"
  | "reconsideracion"
  | "otra";

export type TipoSesion =
  | "ordinaria"
  | "extraordinaria"
  | "especial"
  | "asamblea_mayores_contribuyentes";

export interface Reglamento {
  quorum: {
    /**
     * Fracción del total de miembros del padrón de la sesión que se requiere.
     * `mayoria_absoluta` = más de la mitad (⌊n/2⌋ + 1).
     * `fraccion` = ⌈n × numerador / denominador⌉.
     */
    regla: "mayoria_absoluta" | "fraccion";
    numerador?: number;
    denominador?: number;
  };
  presidencia: {
    /** Si quien preside cuenta para el quórum y para la base de presentes. */
    cuentaParaQuorum: boolean;
    /**
     * `solo_desempate`: no vota salvo para desempatar.
     * `siempre`: vota como cualquier miembro.
     */
    voto: "solo_desempate" | "siempre";
    /** Si vota siempre y aun así hay empate: decide con doble voto o el asunto se rechaza. */
    empateConVotoSiempre: "doble_voto" | "rechazado";
  };
  abstencion: {
    /**
     * `no_permitida`: solo afirmativo o negativo.
     * `requiere_autorizacion`: el cuerpo debe autorizarla (moción aprobada) para cada miembro.
     * `libre`: cualquier miembro puede abstenerse.
     */
    modo: "no_permitida" | "requiere_autorizacion" | "libre";
    /**
     * Cómo pesan las abstenciones en una mayoría calculada sobre presentes:
     * `cuenta_como_presente`: integran la base (efecto práctico: suman en contra).
     * `se_descuenta`: se restan de la base.
     */
    enBasePresentes: "cuenta_como_presente" | "se_descuenta";
  };
  /** Qué se ve en la pantalla y el portal públicos mientras la votación está abierta. */
  tableroPublico: "al_cierre" | "en_vivo";
  /**
   * Si un miembro está sin conexión al momento del cierre:
   * `no_cuenta`: su voto no se computa y figura "sin conexión".
   * `cuenta`: se computa el último voto emitido.
   */
  votoSinConexion: "no_cuenta" | "cuenta";
  /** Segundos sin latido para considerar que un dispositivo está sin conexión. */
  segundosSinConexion: number;
  mayoriasPorDefecto: {
    expedientes: Record<TipoExpediente, ReglaMayoria>;
    mociones: Record<TipoMocion, ReglaMayoria>;
  };
}

export interface ConteoVotos {
  afirmativo: number;
  negativo: number;
  abstencion: number;
}

export type EstadoResultado = "aprobado" | "rechazado" | "empate";

export interface Resultado {
  estado: EstadoResultado;
  /** Votos afirmativos que se requerían (para la simple: negativos + 1). */
  requeridos: number;
  /** Afirmativos obtenidos, incluido el voto de Presidencia si corresponde. */
  obtenidos: number;
  /** Base sobre la que se calculó la mayoría. */
  base: number;
  baseDescripcion: string;
  conteo: ConteoVotos;
  /** Si el voto de Presidencia definió el resultado. */
  definioPresidencia: boolean;
  detalle: string;
}
