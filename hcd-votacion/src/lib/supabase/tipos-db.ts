
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "articulos": {
                  Row: {
                    "expediente_id": string,"id": string,"numero": number,"texto": string
                  }
                  ComputedFields: never
                  Insert: {
                    "expediente_id": string,"id"?: string,"numero": number,"texto": string
                  }
                  Update: {
                    "expediente_id"?: string,"id"?: string,"numero"?: number,"texto"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "articulos_expediente_id_fkey"
      columns: ["expediente_id"]
isOneToOne: false
      referencedRelation: "expedientes"
      referencedColumns: ["id"]
    }
                  ]
                },"asistencia": {
                  Row: {
                    "actualizado_en": string,"actualizado_por": string | null,"miembro_id": string,"motivo": string | null,"origen": string,"presente": boolean,"sesion_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"actualizado_por"?: string | null,"miembro_id": string,"motivo"?: string | null,"origen"?: string,"presente"?: boolean,"sesion_id": string
                  }
                  Update: {
                    "actualizado_en"?: string,"actualizado_por"?: string | null,"miembro_id"?: string,"motivo"?: string | null,"origen"?: string,"presente"?: boolean,"sesion_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "asistencia_sesion_id_miembro_id_fkey"
      columns: ["sesion_id","miembro_id"]
isOneToOne: true
      referencedRelation: "sesion_padron"
      referencedColumns: ["sesion_id","miembro_id"]
    }
                  ]
                },"autorizaciones_abstencion": {
                  Row: {
                    "creada_en": string,"id": string,"item_id": string | null,"miembro_id": string,"mocion_id": string | null,"sesion_id": string,"votacion_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "creada_en"?: string,"id"?: string,"item_id"?: string | null,"miembro_id": string,"mocion_id"?: string | null,"sesion_id": string,"votacion_id"?: string | null
                  }
                  Update: {
                    "creada_en"?: string,"id"?: string,"item_id"?: string | null,"miembro_id"?: string,"mocion_id"?: string | null,"sesion_id"?: string,"votacion_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "autorizaciones_abstencion_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "od_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "autorizaciones_abstencion_miembro_id_fkey"
      columns: ["miembro_id"]
isOneToOne: false
      referencedRelation: "miembros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "autorizaciones_abstencion_mocion_id_fkey"
      columns: ["mocion_id"]
isOneToOne: false
      referencedRelation: "mociones"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "autorizaciones_abstencion_sesion_id_fkey"
      columns: ["sesion_id"]
isOneToOne: false
      referencedRelation: "sesiones"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "autorizaciones_abstencion_votacion_id_fkey"
      columns: ["votacion_id"]
isOneToOne: false
      referencedRelation: "votaciones"
      referencedColumns: ["id"]
    }
                  ]
                },"bloques": {
                  Row: {
                    "activo": boolean,"color": string,"creado_en": string,"id": string,"interbloque_id": string | null,"nombre": string,"orden": number,"sigla": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"color"?: string,"creado_en"?: string,"id"?: string,"interbloque_id"?: string | null,"nombre": string,"orden"?: number,"sigla"?: string | null
                  }
                  Update: {
                    "activo"?: boolean,"color"?: string,"creado_en"?: string,"id"?: string,"interbloque_id"?: string | null,"nombre"?: string,"orden"?: number,"sigla"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "bloques_interbloque_id_fkey"
      columns: ["interbloque_id"]
isOneToOne: false
      referencedRelation: "interbloques"
      referencedColumns: ["id"]
    }
                  ]
                },"comisiones": {
                  Row: {
                    "creado_en": string,"id": string,"nombre": string,"sigla": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"id"?: string,"nombre": string,"sigla"?: string | null
                  }
                  Update: {
                    "creado_en"?: string,"id"?: string,"nombre"?: string,"sigla"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"credenciales": {
                  Row: {
                    "codigo": string,"creada_en": string,"creada_por": string | null,"expira_en": string,"id": string,"intentos": number,"miembro_id": string,"pin_hash": string,"pin_sal": string,"revocada_en": string | null,"sesion_id": string | null,"token_hash": string,"usada_en": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo": string,"creada_en"?: string,"creada_por"?: string | null,"expira_en": string,"id"?: string,"intentos"?: number,"miembro_id": string,"pin_hash": string,"pin_sal": string,"revocada_en"?: string | null,"sesion_id"?: string | null,"token_hash": string,"usada_en"?: string | null
                  }
                  Update: {
                    "codigo"?: string,"creada_en"?: string,"creada_por"?: string | null,"expira_en"?: string,"id"?: string,"intentos"?: number,"miembro_id"?: string,"pin_hash"?: string,"pin_sal"?: string,"revocada_en"?: string | null,"sesion_id"?: string | null,"token_hash"?: string,"usada_en"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "credenciales_miembro_id_fkey"
      columns: ["miembro_id"]
isOneToOne: false
      referencedRelation: "miembros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "credenciales_sesion_id_fkey"
      columns: ["sesion_id"]
isOneToOne: false
      referencedRelation: "sesiones"
      referencedColumns: ["id"]
    }
                  ]
                },"cuartos_intermedios": {
                  Row: {
                    "fin": string | null,"id": string,"inicio": string,"motivo": string,"sesion_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "fin"?: string | null,"id"?: string,"inicio"?: string,"motivo"?: string,"sesion_id": string
                  }
                  Update: {
                    "fin"?: string | null,"id"?: string,"inicio"?: string,"motivo"?: string,"sesion_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cuartos_intermedios_sesion_id_fkey"
      columns: ["sesion_id"]
isOneToOne: false
      referencedRelation: "sesiones"
      referencedColumns: ["id"]
    }
                  ]
                },"cuerpo": {
                  Row: {
                    "actualizado_en": string,"id": number,"localidad": string,"nombre": string,"reglamento": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"id"?: number,"localidad"?: string,"nombre"?: string,"reglamento"?: NonNullable<Json>
                  }
                  Update: {
                    "actualizado_en"?: string,"id"?: number,"localidad"?: string,"nombre"?: string,"reglamento"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"despachos": {
                  Row: {
                    "comision_id": string | null,"creado_en": string,"expediente_id": string,"fecha": string,"id": string,"texto": string,"tipo": Database["public"]['Enums']["tipo_despacho"]
                  }
                  ComputedFields: never
                  Insert: {
                    "comision_id"?: string | null,"creado_en"?: string,"expediente_id": string,"fecha"?: string,"id"?: string,"texto"?: string,"tipo": Database["public"]['Enums']["tipo_despacho"]
                  }
                  Update: {
                    "comision_id"?: string | null,"creado_en"?: string,"expediente_id"?: string,"fecha"?: string,"id"?: string,"texto"?: string,"tipo"?: Database["public"]['Enums']["tipo_despacho"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "despachos_comision_id_fkey"
      columns: ["comision_id"]
isOneToOne: false
      referencedRelation: "comisiones"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "despachos_expediente_id_fkey"
      columns: ["expediente_id"]
isOneToOne: false
      referencedRelation: "expedientes"
      referencedColumns: ["id"]
    }
                  ]
                },"dispositivos_activos": {
                  Row: {
                    "conectado_en": string,"miembro_id": string,"session_id": string,"ultimo_latido": string,"user_agent": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "conectado_en"?: string,"miembro_id": string,"session_id": string,"ultimo_latido"?: string,"user_agent"?: string | null
                  }
                  Update: {
                    "conectado_en"?: string,"miembro_id"?: string,"session_id"?: string,"ultimo_latido"?: string,"user_agent"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "dispositivos_activos_miembro_id_fkey"
      columns: ["miembro_id"]
isOneToOne: true
      referencedRelation: "miembros"
      referencedColumns: ["id"]
    }
                  ]
                },"eventos": {
                  Row: {
                    "actor_miembro_id": string | null,"actor_user_id": string | null,"categoria": string,"datos": NonNullable<Json>,"descripcion": string,"hash": string,"hash_anterior": string,"id": number,"ocurrido_en": string,"sesion_id": string | null,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_miembro_id"?: string | null,"actor_user_id"?: string | null,"categoria"?: string,"datos"?: NonNullable<Json>,"descripcion"?: string,"hash"?: string,"hash_anterior"?: string,"id"?: never,"ocurrido_en"?: string,"sesion_id"?: string | null,"tipo": string
                  }
                  Update: {
                    "actor_miembro_id"?: string | null,"actor_user_id"?: string | null,"categoria"?: string,"datos"?: NonNullable<Json>,"descripcion"?: string,"hash"?: string,"hash_anterior"?: string,"id"?: never,"ocurrido_en"?: string,"sesion_id"?: string | null,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "eventos_sesion_id_fkey"
      columns: ["sesion_id"]
isOneToOne: false
      referencedRelation: "sesiones"
      referencedColumns: ["id"]
    }
                  ]
                },"expedientes": {
                  Row: {
                    "autor": string,"bloque_id": string | null,"caratula": string,"comision_id": string | null,"creado_en": string,"fecha_ingreso": string,"id": string,"numero": string,"tipo": Database["public"]['Enums']["tipo_expediente"]
                  }
                  ComputedFields: never
                  Insert: {
                    "autor"?: string,"bloque_id"?: string | null,"caratula": string,"comision_id"?: string | null,"creado_en"?: string,"fecha_ingreso"?: string,"id"?: string,"numero": string,"tipo": Database["public"]['Enums']["tipo_expediente"]
                  }
                  Update: {
                    "autor"?: string,"bloque_id"?: string | null,"caratula"?: string,"comision_id"?: string | null,"creado_en"?: string,"fecha_ingreso"?: string,"id"?: string,"numero"?: string,"tipo"?: Database["public"]['Enums']["tipo_expediente"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "expedientes_bloque_id_fkey"
      columns: ["bloque_id"]
isOneToOne: false
      referencedRelation: "bloques"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expedientes_comision_id_fkey"
      columns: ["comision_id"]
isOneToOne: false
      referencedRelation: "comisiones"
      referencedColumns: ["id"]
    }
                  ]
                },"interbloques": {
                  Row: {
                    "color": string,"creado_en": string,"id": string,"nombre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string,"creado_en"?: string,"id"?: string,"nombre": string
                  }
                  Update: {
                    "color"?: string,"creado_en"?: string,"id"?: string,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"miembros": {
                  Row: {
                    "activo": boolean,"apellido": string,"bloque_id": string | null,"creado_en": string,"dado_de_baja_en": string | null,"foto_url": string | null,"id": string,"nombre": string,"tipo": Database["public"]['Enums']["tipo_miembro"],"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"apellido": string,"bloque_id"?: string | null,"creado_en"?: string,"dado_de_baja_en"?: string | null,"foto_url"?: string | null,"id"?: string,"nombre": string,"tipo"?: Database["public"]['Enums']["tipo_miembro"],"user_id"?: string | null
                  }
                  Update: {
                    "activo"?: boolean,"apellido"?: string,"bloque_id"?: string | null,"creado_en"?: string,"dado_de_baja_en"?: string | null,"foto_url"?: string | null,"id"?: string,"nombre"?: string,"tipo"?: Database["public"]['Enums']["tipo_miembro"],"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "miembros_bloque_id_fkey"
      columns: ["bloque_id"]
isOneToOne: false
      referencedRelation: "bloques"
      referencedColumns: ["id"]
    }
                  ]
                },"mociones": {
                  Row: {
                    "beneficiario_id": string | null,"creada_en": string,"descripcion": string,"estado": Database["public"]['Enums']["estado_mocion"],"id": string,"item_id": string | null,"proponente_id": string | null,"regla": NonNullable<Json>,"sesion_id": string,"tipo": Database["public"]['Enums']["tipo_mocion"]
                  }
                  ComputedFields: never
                  Insert: {
                    "beneficiario_id"?: string | null,"creada_en"?: string,"descripcion"?: string,"estado"?: Database["public"]['Enums']["estado_mocion"],"id"?: string,"item_id"?: string | null,"proponente_id"?: string | null,"regla": NonNullable<Json>,"sesion_id": string,"tipo": Database["public"]['Enums']["tipo_mocion"]
                  }
                  Update: {
                    "beneficiario_id"?: string | null,"creada_en"?: string,"descripcion"?: string,"estado"?: Database["public"]['Enums']["estado_mocion"],"id"?: string,"item_id"?: string | null,"proponente_id"?: string | null,"regla"?: NonNullable<Json>,"sesion_id"?: string,"tipo"?: Database["public"]['Enums']["tipo_mocion"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "mociones_beneficiario_id_fkey"
      columns: ["beneficiario_id"]
isOneToOne: false
      referencedRelation: "miembros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mociones_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "od_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mociones_proponente_id_fkey"
      columns: ["proponente_id"]
isOneToOne: false
      referencedRelation: "miembros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mociones_sesion_id_fkey"
      columns: ["sesion_id"]
isOneToOne: false
      referencedRelation: "sesiones"
      referencedColumns: ["id"]
    }
                  ]
                },"movimientos": {
                  Row: {
                    "hora": string,"id": number,"miembro_id": string,"motivo": string | null,"origen": string,"sesion_id": string,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hora"?: string,"id"?: never,"miembro_id": string,"motivo"?: string | null,"origen": string,"sesion_id": string,"tipo": string
                  }
                  Update: {
                    "hora"?: string,"id"?: never,"miembro_id"?: string,"motivo"?: string | null,"origen"?: string,"sesion_id"?: string,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "movimientos_miembro_id_fkey"
      columns: ["miembro_id"]
isOneToOne: false
      referencedRelation: "miembros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "movimientos_sesion_id_fkey"
      columns: ["sesion_id"]
isOneToOne: false
      referencedRelation: "sesiones"
      referencedColumns: ["id"]
    }
                  ]
                },"od_items": {
                  Row: {
                    "estado": Database["public"]['Enums']["estado_item"],"expediente_id": string | null,"id": string,"notas": string,"posicion": number,"regla": Json | null,"seccion_id": string,"sesion_id": string,"titulo": string,"votacion_en_particular": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "estado"?: Database["public"]['Enums']["estado_item"],"expediente_id"?: string | null,"id"?: string,"notas"?: string,"posicion"?: number,"regla"?: Json | null,"seccion_id": string,"sesion_id": string,"titulo"?: string,"votacion_en_particular"?: boolean
                  }
                  Update: {
                    "estado"?: Database["public"]['Enums']["estado_item"],"expediente_id"?: string | null,"id"?: string,"notas"?: string,"posicion"?: number,"regla"?: Json | null,"seccion_id"?: string,"sesion_id"?: string,"titulo"?: string,"votacion_en_particular"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "od_items_expediente_id_fkey"
      columns: ["expediente_id"]
isOneToOne: false
      referencedRelation: "expedientes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "od_items_seccion_id_fkey"
      columns: ["seccion_id"]
isOneToOne: false
      referencedRelation: "od_secciones"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "od_items_sesion_id_fkey"
      columns: ["sesion_id"]
isOneToOne: false
      referencedRelation: "sesiones"
      referencedColumns: ["id"]
    }
                  ]
                },"od_secciones": {
                  Row: {
                    "id": string,"posicion": number,"sesion_id": string,"titulo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"posicion"?: number,"sesion_id": string,"titulo": string
                  }
                  Update: {
                    "id"?: string,"posicion"?: number,"sesion_id"?: string,"titulo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "od_secciones_sesion_id_fkey"
      columns: ["sesion_id"]
isOneToOne: false
      referencedRelation: "sesiones"
      referencedColumns: ["id"]
    }
                  ]
                },"perfiles": {
                  Row: {
                    "creado_en": string,"miembro_id": string | null,"nombre_visible": string,"rol": Database["public"]['Enums']["rol_usuario"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"miembro_id"?: string | null,"nombre_visible"?: string,"rol": Database["public"]['Enums']["rol_usuario"],"user_id": string
                  }
                  Update: {
                    "creado_en"?: string,"miembro_id"?: string | null,"nombre_visible"?: string,"rol"?: Database["public"]['Enums']["rol_usuario"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "perfiles_miembro_id_fkey"
      columns: ["miembro_id"]
isOneToOne: true
      referencedRelation: "miembros"
      referencedColumns: ["id"]
    }
                  ]
                },"sesion_padron": {
                  Row: {
                    "apellido": string,"bloque_color": string | null,"bloque_id": string | null,"bloque_nombre": string | null,"es_presidencia": boolean,"miembro_id": string,"nombre": string,"orden": number,"sesion_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "apellido": string,"bloque_color"?: string | null,"bloque_id"?: string | null,"bloque_nombre"?: string | null,"es_presidencia"?: boolean,"miembro_id": string,"nombre": string,"orden"?: number,"sesion_id": string
                  }
                  Update: {
                    "apellido"?: string,"bloque_color"?: string | null,"bloque_id"?: string | null,"bloque_nombre"?: string | null,"es_presidencia"?: boolean,"miembro_id"?: string,"nombre"?: string,"orden"?: number,"sesion_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sesion_padron_miembro_id_fkey"
      columns: ["miembro_id"]
isOneToOne: false
      referencedRelation: "miembros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sesion_padron_sesion_id_fkey"
      columns: ["sesion_id"]
isOneToOne: false
      referencedRelation: "sesiones"
      referencedColumns: ["id"]
    }
                  ]
                },"sesiones": {
                  Row: {
                    "abierta_en": string | null,"creado_en": string,"estado": Database["public"]['Enums']["estado_sesion"],"fecha": string,"hora_convocada": string | null,"id": string,"item_actual_id": string | null,"levantada_en": string | null,"numero": number,"periodo": number,"publica": boolean,"reglamento": NonNullable<Json>,"tipo": Database["public"]['Enums']["tipo_sesion"],"titulo": string,"ultimo_quorum": boolean | null
                  }
                  ComputedFields: never
                  Insert: {
                    "abierta_en"?: string | null,"creado_en"?: string,"estado"?: Database["public"]['Enums']["estado_sesion"],"fecha"?: string,"hora_convocada"?: string | null,"id"?: string,"item_actual_id"?: string | null,"levantada_en"?: string | null,"numero": number,"periodo"?: number,"publica"?: boolean,"reglamento"?: NonNullable<Json>,"tipo"?: Database["public"]['Enums']["tipo_sesion"],"titulo"?: string,"ultimo_quorum"?: boolean | null
                  }
                  Update: {
                    "abierta_en"?: string | null,"creado_en"?: string,"estado"?: Database["public"]['Enums']["estado_sesion"],"fecha"?: string,"hora_convocada"?: string | null,"id"?: string,"item_actual_id"?: string | null,"levantada_en"?: string | null,"numero"?: number,"periodo"?: number,"publica"?: boolean,"reglamento"?: NonNullable<Json>,"tipo"?: Database["public"]['Enums']["tipo_sesion"],"titulo"?: string,"ultimo_quorum"?: boolean | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sesiones_item_actual_fk"
      columns: ["item_actual_id"]
isOneToOne: false
      referencedRelation: "od_items"
      referencedColumns: ["id"]
    }
                  ]
                },"votacion_participacion": {
                  Row: {
                    "miembro_id": string,"votacion_id": string,"voto_en": string
                  }
                  ComputedFields: never
                  Insert: {
                    "miembro_id": string,"votacion_id": string,"voto_en"?: string
                  }
                  Update: {
                    "miembro_id"?: string,"votacion_id"?: string,"voto_en"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "votacion_participacion_miembro_id_fkey"
      columns: ["miembro_id"]
isOneToOne: false
      referencedRelation: "miembros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "votacion_participacion_votacion_id_fkey"
      columns: ["votacion_id"]
isOneToOne: false
      referencedRelation: "votaciones"
      referencedColumns: ["id"]
    }
                  ]
                },"votaciones": {
                  Row: {
                    "abierta_en": string,"abierta_por": string | null,"articulo_id": string | null,"cerrada_en": string | null,"cerrada_por": string | null,"cierra_en": string | null,"desempate": Database["public"]['Enums']["opcion_voto"] | null,"estado": Database["public"]['Enums']["estado_votacion"],"id": string,"item_id": string | null,"mocion_id": string | null,"modalidad": Database["public"]['Enums']["modalidad_votacion"],"numero": number,"presentes": number | null,"presidencia_presente": boolean | null,"regla": NonNullable<Json>,"resultado": Json | null,"sesion_id": string,"titulo": string,"total_cuerpo": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "abierta_en"?: string,"abierta_por"?: string | null,"articulo_id"?: string | null,"cerrada_en"?: string | null,"cerrada_por"?: string | null,"cierra_en"?: string | null,"desempate"?: Database["public"]['Enums']["opcion_voto"] | null,"estado"?: Database["public"]['Enums']["estado_votacion"],"id"?: string,"item_id"?: string | null,"mocion_id"?: string | null,"modalidad": Database["public"]['Enums']["modalidad_votacion"],"numero": number,"presentes"?: number | null,"presidencia_presente"?: boolean | null,"regla": NonNullable<Json>,"resultado"?: Json | null,"sesion_id": string,"titulo": string,"total_cuerpo"?: number | null
                  }
                  Update: {
                    "abierta_en"?: string,"abierta_por"?: string | null,"articulo_id"?: string | null,"cerrada_en"?: string | null,"cerrada_por"?: string | null,"cierra_en"?: string | null,"desempate"?: Database["public"]['Enums']["opcion_voto"] | null,"estado"?: Database["public"]['Enums']["estado_votacion"],"id"?: string,"item_id"?: string | null,"mocion_id"?: string | null,"modalidad"?: Database["public"]['Enums']["modalidad_votacion"],"numero"?: number,"presentes"?: number | null,"presidencia_presente"?: boolean | null,"regla"?: NonNullable<Json>,"resultado"?: Json | null,"sesion_id"?: string,"titulo"?: string,"total_cuerpo"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "votaciones_articulo_id_fkey"
      columns: ["articulo_id"]
isOneToOne: false
      referencedRelation: "articulos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "votaciones_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "od_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "votaciones_mocion_id_fkey"
      columns: ["mocion_id"]
isOneToOne: false
      referencedRelation: "mociones"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "votaciones_sesion_id_fkey"
      columns: ["sesion_id"]
isOneToOne: false
      referencedRelation: "sesiones"
      referencedColumns: ["id"]
    }
                  ]
                },"votos": {
                  Row: {
                    "emitido_en": string,"miembro_id": string,"opcion": Database["public"]['Enums']["opcion_voto"],"via": Database["public"]['Enums']["via_voto"],"votacion_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "emitido_en"?: string,"miembro_id": string,"opcion": Database["public"]['Enums']["opcion_voto"],"via"?: Database["public"]['Enums']["via_voto"],"votacion_id": string
                  }
                  Update: {
                    "emitido_en"?: string,"miembro_id"?: string,"opcion"?: Database["public"]['Enums']["opcion_voto"],"via"?: Database["public"]['Enums']["via_voto"],"votacion_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "votos_miembro_id_fkey"
      columns: ["miembro_id"]
isOneToOne: false
      referencedRelation: "miembros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "votos_votacion_id_fkey"
      columns: ["votacion_id"]
isOneToOne: false
      referencedRelation: "votaciones"
      referencedColumns: ["id"]
    }
                  ]
                },"votos_historial": {
                  Row: {
                    "emitido_en": string,"id": number,"miembro_id": string,"opcion": Database["public"]['Enums']["opcion_voto"],"via": Database["public"]['Enums']["via_voto"],"votacion_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "emitido_en"?: string,"id"?: never,"miembro_id": string,"opcion": Database["public"]['Enums']["opcion_voto"],"via": Database["public"]['Enums']["via_voto"],"votacion_id": string
                  }
                  Update: {
                    "emitido_en"?: string,"id"?: never,"miembro_id"?: string,"opcion"?: Database["public"]['Enums']["opcion_voto"],"via"?: Database["public"]['Enums']["via_voto"],"votacion_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "votos_historial_miembro_id_fkey"
      columns: ["miembro_id"]
isOneToOne: false
      referencedRelation: "miembros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "votos_historial_votacion_id_fkey"
      columns: ["votacion_id"]
isOneToOne: false
      referencedRelation: "votaciones"
      referencedColumns: ["id"]
    }
                  ]
                },"votos_nominales": {
                  Row: {
                    "apellido": string,"bloque_color": string | null,"bloque_nombre": string | null,"computado": boolean,"es_presidencia": boolean,"miembro_id": string,"motivo": Database["public"]['Enums']["motivo_no_computado"] | null,"nombre": string,"opcion": Database["public"]['Enums']["opcion_voto"] | null,"votacion_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "apellido": string,"bloque_color"?: string | null,"bloque_nombre"?: string | null,"computado": boolean,"es_presidencia"?: boolean,"miembro_id": string,"motivo"?: Database["public"]['Enums']["motivo_no_computado"] | null,"nombre": string,"opcion"?: Database["public"]['Enums']["opcion_voto"] | null,"votacion_id": string
                  }
                  Update: {
                    "apellido"?: string,"bloque_color"?: string | null,"bloque_nombre"?: string | null,"computado"?: boolean,"es_presidencia"?: boolean,"miembro_id"?: string,"motivo"?: Database["public"]['Enums']["motivo_no_computado"] | null,"nombre"?: string,"opcion"?: Database["public"]['Enums']["opcion_voto"] | null,"votacion_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "votos_nominales_miembro_id_fkey"
      columns: ["miembro_id"]
isOneToOne: false
      referencedRelation: "miembros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "votos_nominales_votacion_id_fkey"
      columns: ["votacion_id"]
isOneToOne: false
      referencedRelation: "votaciones"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "abrir_sesion":
{ Args: { "p_sesion": string }; Returns: undefined
                           },
"abrir_votacion":
{ Args: { "p_articulo"?: string,"p_item"?: string,"p_mocion"?: string,"p_modalidad": Database["public"]['Enums']["modalidad_votacion"],"p_regla": Json,"p_segundos"?: number,"p_sesion": string,"p_titulo": string }; Returns: string
                           },
"ahora":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"anular_votacion":
{ Args: { "p_motivo": string,"p_votacion": string }; Returns: undefined
                           },
"armar_padron":
{ Args: { "p_miembros": (string)[],"p_presidencia": string,"p_sesion": string }; Returns: undefined
                           },
"autorizar_abstencion":
{ Args: { "p_item"?: string,"p_miembro": string,"p_sesion": string,"p_votacion"?: string }; Returns: undefined
                           },
"cambiar_estado_item":
{ Args: { "p_estado": Database["public"]['Enums']["estado_item"],"p_item": string }; Returns: undefined
                           },
"cerrar_votacion":
{ Args: { "p_votacion": string }; Returns: Json
                           },
"crear_mocion":
{ Args: { "p_beneficiario"?: string,"p_descripcion": string,"p_item"?: string,"p_proponente"?: string,"p_regla": Json,"p_sesion": string,"p_tipo": Database["public"]['Enums']["tipo_mocion"] }; Returns: string
                           },
"dar_presente":
{ Args: { "p_sesion": string }; Returns: undefined
                           },
"datos_resultado":
{ Args: { "p_votacion": string }; Returns: Json
                           },
"dispositivo_valido":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"emitir_voto":
{ Args: { "p_opcion": Database["public"]['Enums']["opcion_voto"],"p_votacion": string }; Returns: Json
                           },
"emitir_voto_presidencia":
{ Args: { "p_opcion": Database["public"]['Enums']["opcion_voto"],"p_votacion": string }; Returns: Json
                           },
"es_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"esta_conectado":
{ Args: { "p_miembro": string,"p_sesion": string }; Returns: boolean
                           },
"exigir_rol":
{ Args: { "roles": (Database["public"]['Enums']["rol_usuario"])[] }; Returns: undefined
                           },
"hash_evento":
{ Args: { "p_anterior": string,"p_datos": Json,"p_id": number,"p_ocurrido": string,"p_sesion": string,"p_tipo": string }; Returns: string
                           },
"hay_quorum":
{ Args: { "p_sesion": string }; Returns: boolean
                           },
"latido":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"levantar_sesion":
{ Args: { "p_sesion": string }; Returns: undefined
                           },
"marcar_asistencia":
{ Args: { "p_miembro": string,"p_motivo"?: string,"p_presente": boolean,"p_sesion": string }; Returns: undefined
                           },
"mi_miembro_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"mi_rol":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["rol_usuario"]
                           },
"motivo_no_puede_votar":
{ Args: { "p_miembro": string,"p_opcion": Database["public"]['Enums']["opcion_voto"],"p_via": Database["public"]['Enums']["via_voto"],"p_votacion": string }; Returns: string
                           },
"nombre_miembro":
{ Args: { "p_miembro": string }; Returns: string
                           },
"pasar_a_cuarto_intermedio":
{ Args: { "p_motivo"?: string,"p_sesion": string }; Returns: undefined
                           },
"poner_en_tratamiento":
{ Args: { "p_item": string }; Returns: undefined
                           },
"puede_ver_sesion":
{ Args: { "p_sesion": string }; Returns: boolean
                           },
"puede_votar":
{ Args: { "p_opcion": Database["public"]['Enums']["opcion_voto"],"p_votacion": string }; Returns: boolean
                           },
"quorum_sesion":
{ Args: { "p_sesion": string }; Returns: {
              "hay": boolean,"presentes": number,"presidencia_presente": boolean,"requerido": number,"total": number
            }[]
                           },
"reanudar_sesion":
{ Args: { "p_sesion": string }; Returns: undefined
                           },
"registrar_desempate":
{ Args: { "p_opcion": Database["public"]['Enums']["opcion_voto"],"p_votacion": string }; Returns: undefined
                           },
"registrar_dispositivo":
{ Args: { "p_user_agent"?: string }; Returns: Json
                           },
"registrar_evento":
{ Args: { "p_categoria"?: string,"p_datos"?: Json,"p_descripcion": string,"p_sesion": string,"p_tipo": string }; Returns: undefined
                           },
"registrar_resultado":
{ Args: { "p_resultado": Json,"p_votacion": string }; Returns: undefined
                           },
"reglamento_de":
{ Args: { "p_sesion": string }; Returns: Json
                           },
"reordenar_orden_del_dia":
{ Args: { "p_items": Json,"p_secciones": Json,"p_sesion": string }; Returns: undefined
                           },
"retirar_mocion":
{ Args: { "p_mocion": string }; Returns: undefined
                           },
"sesion_editable":
{ Args: { "p_sesion": string }; Returns: boolean
                           },
"tiene_rol":
{ Args: { "roles": (Database["public"]['Enums']["rol_usuario"])[] }; Returns: boolean
                           },
"validar_regla":
{ Args: { "p_regla": Json }; Returns: Json
                           },
"verificar_cadena_eventos":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"votacion_cerrada_visible":
{ Args: { "p_votacion": string }; Returns: boolean
                           },
"votacion_visible":
{ Args: { "p_votacion": string }; Returns: boolean
                           },
"votos_en_vivo":
{ Args: { "p_votacion": string }; Returns: {
              "miembro_id": string,"opcion": Database["public"]['Enums']["opcion_voto"]
            }[]
                           }
          }
          Enums: {
            "estado_item": "pendiente"|"en_tratamiento"|"aprobado"|"rechazado"|"aprobado_en_general"|"vuelta_a_comision"|"con_preferencia"|"retirado"|"tratado","estado_mocion": "propuesta"|"en_votacion"|"aprobada"|"rechazada"|"retirada","estado_sesion": "convocada"|"abierta"|"cuarto_intermedio"|"levantada","estado_votacion": "abierta"|"cerrada"|"anulada","modalidad_votacion": "general"|"particular"|"mocion"|"unica","motivo_no_computado": "ausente"|"no_voto"|"sin_conexion"|"presidencia","opcion_voto": "afirmativo"|"negativo"|"abstencion","rol_usuario": "admin"|"presidencia"|"secretaria"|"concejal","tipo_despacho": "mayoria"|"minoria"|"unanime","tipo_expediente": "ordenanza"|"decreto"|"resolucion"|"comunicacion","tipo_miembro": "concejal"|"mayor_contribuyente","tipo_mocion": "de_orden"|"de_preferencia"|"sobre_tablas"|"vuelta_a_comision"|"apartamiento_reglamento"|"autorizacion_abstencion"|"reconsideracion"|"otra","tipo_sesion": "ordinaria"|"extraordinaria"|"especial"|"asamblea_mayores_contribuyentes","via_voto": "dispositivo"|"presidencia"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "estado_item": ["pendiente", "en_tratamiento", "aprobado", "rechazado", "aprobado_en_general", "vuelta_a_comision", "con_preferencia", "retirado", "tratado"],"estado_mocion": ["propuesta", "en_votacion", "aprobada", "rechazada", "retirada"],"estado_sesion": ["convocada", "abierta", "cuarto_intermedio", "levantada"],"estado_votacion": ["abierta", "cerrada", "anulada"],"modalidad_votacion": ["general", "particular", "mocion", "unica"],"motivo_no_computado": ["ausente", "no_voto", "sin_conexion", "presidencia"],"opcion_voto": ["afirmativo", "negativo", "abstencion"],"rol_usuario": ["admin", "presidencia", "secretaria", "concejal"],"tipo_despacho": ["mayoria", "minoria", "unanime"],"tipo_expediente": ["ordenanza", "decreto", "resolucion", "comunicacion"],"tipo_miembro": ["concejal", "mayor_contribuyente"],"tipo_mocion": ["de_orden", "de_preferencia", "sobre_tablas", "vuelta_a_comision", "apartamiento_reglamento", "autorizacion_abstencion", "reconsideracion", "otra"],"tipo_sesion": ["ordinaria", "extraordinaria", "especial", "asamblea_mayores_contribuyentes"],"via_voto": ["dispositivo", "presidencia"]
          }
        }
} as const
