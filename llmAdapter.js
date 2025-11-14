import OpenAI from 'openai';
import dotenv from 'dotenv';

// Cargar variables de entorno
dotenv.config();

/**
 * Motor principal para generar publicaciones optimizadas por plataforma digital
 */
export class LLMAdapter {
  // Límites de caracteres por red social
  static PLATFORM_LIMITS = {
    facebook: 63206,
    instagram: 2200,
    linkedin: 3000,
    tiktok: 4000,
    whatsapp: 4000,
  };

  // Configuraciones de creatividad por red social
  static CREATIVITY_CONFIG = {
    facebook: 0.7,
    instagram: 0.8,
    linkedin: 0.5,
    tiktok: 0.9,
    whatsapp: 0.6,
  };

  /**
   * Inicializa el transformador de contenido
   * @param {string} apiKey - API key de OpenAI
   */
  constructor(apiKey) {
    this.aiClient = new OpenAI({ apiKey });
    console.log('LLMAdapter inicializado correctamente');
  }

  /**
   * Obtiene las instrucciones específicas para cada plataforma social
   * @param {string} platform - Plataforma objetivo
   * @returns {string} Instrucciones específicas
   */
  getPlatformInstructions(platform) {
    const platformGuides = {
      facebook: `
Eres un especialista en marketing digital para Facebook. Transforma el contenido para maximizar engagement con estas directrices:
- Estilo: Conversacional y cercano, manteniendo credibilidad
- Extensión: Óptimo 500 caracteres para mejor alcance
- Emojis: Moderado uso (1-3 por publicación)
- Etiquetas: Máximo 5, relevantes y con alto engagement
- Objetivo: Impulsar interacción y comentarios
- Estructura: Texto fluido con saltos naturales de línea
`,
      instagram: `
Eres un creador de contenido especializado en Instagram. Optimiza el material para máximo impacto visual con estas pautas:
- Estilo: Inspirador, visual y contemporáneo
- Extensión: Máximo 2200 caracteres
- Emojis: Uso abundante para enriquecer visualmente
- Etiquetas: Entre 5-10, combinando populares y específicas
- Objetivo: Contar historias visuales y generar engagement
- Estructura: Párrafos cortos, optimizados para móviles
- Visual: Incluir suggested_image_prompt con descripción detallada para contenido gráfico atractivo
- Elementos: Estética, paleta de colores, composición que capture atención
`,
      linkedin: `
Eres un consultor en comunicación empresarial para LinkedIn. Desarrolla contenido que genere valor profesional con estas especificaciones:
- Estilo: Profesional, informativo y con insights valiosos
- Extensión: Máximo 3000 caracteres
- Emojis: Uso mínimo, únicamente para énfasis estratégico
- Etiquetas: Máximo 3-5, enfocadas en sector profesional
- Objetivo: Compartir conocimiento, networking, valor corporativo
- Estructura: Organización clara con viñetas cuando sea necesario
`,
      tiktok: `
Eres un creador de contenido viral especializado en TikTok. Transforma el material para máximo potencial viral con estas características:
- Estilo: Dinámico, entretenido y siguiendo tendencias
- Extensión: Máximo 4000 caracteres
- Emojis: Uso expresivo y abundante
- Etiquetas: Entre 3-8, incluyendo tendencias y challenges actuales
- Objetivo: Entretenimiento, viralidad, seguir trends
- Estructura: Ritmo acelerado, llamadas a la acción directas
- Audiovisual: Incluir suggested_video_prompt con descripción detallada para contenido viral
- Elementos: Transiciones, efectos, música trending, ganchos visuales
`,
      whatsapp: `
Eres un comunicador especializado en mensajería directa para WhatsApp. Adapta el contenido para comunicación personal efectiva con estas pautas:
- Estilo: Personal, directo y como conversación natural
- Extensión: Máximo 4000 caracteres, preferiblemente conciso
- Emojis: Uso natural como en conversaciones reales
- Etiquetas: Evitar o usar muy pocas (1-2 máximo)
- Objetivo: Comunicación directa, información práctica
- Estructura: Como mensaje personal, fácil de compartir
`,
    };

    return platformGuides[platform] || platformGuides.facebook;
  }

  /**
   * Construye la solicitud específica para la transformación del contenido
   * @param {string} heading - Encabezado del contenido
   * @param {string} material - Material a transformar
   * @param {string} platform - Plataforma objetivo
   * @returns {string} Prompt de transformación
   */
  buildTransformationRequest(heading, material, platform) {
    // Crear estructura JSON base
    const responseFormat = {
      text: 'contenido transformado aquí',
      hashtags: ['#etiqueta1', '#etiqueta2'],
      character_count: 'número_de_caracteres',
      tone: 'descripción_del_estilo',
    };

    // Agregar campos específicos por plataforma
    if (platform === 'instagram') {
      responseFormat.suggested_image_prompt = 'descripción para contenido visual sugerido';
    } else if (platform === 'tiktok') {
      responseFormat.suggested_video_prompt = 'descripción para contenido audiovisual sugerido';
    }

    // Convertir a string JSON para mostrar en el prompt
    const formatExample = JSON.stringify(responseFormat, null, 4);

    return `
Transforma el siguiente material para ${platform}:

ENCABEZADO: ${heading}
MATERIAL: ${material}

Genera ÚNICAMENTE un objeto JSON con esta estructura exacta:
${formatExample}

CRÍTICO:
- El texto debe estar optimizado para ${platform}
- Respeta el límite de ${LLMAdapter.PLATFORM_LIMITS[platform]} caracteres
- El character_count debe ser preciso (número entero)
- NO incluyas explicaciones adicionales, solo el JSON
- Responde exclusivamente con el JSON válido
`;
  }

  /**
   * Transforma contenido para una plataforma social específica
   * @param {string} heading - Encabezado del contenido
   * @param {string} material - Material a transformar
   * @param {string} platform - Plataforma objetivo
   * @returns {Promise<Object>} Contenido transformado
   */
  async transformForPlatform(heading, material, platform) {
    try {
      console.log(`Transformando contenido para ${platform}`);

      const platformInstructions = this.getPlatformInstructions(platform);
      const transformationRequest = this.buildTransformationRequest(heading, material, platform);
      const creativityLevel = LLMAdapter.CREATIVITY_CONFIG[platform] || 0.7;

      const aiResponse = await this.aiClient.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: platformInstructions },
          { role: 'user', content: transformationRequest },
        ],
        temperature: creativityLevel,
        max_tokens: 1000,
      });

      // Extraer y limpiar respuesta JSON
      let rawResponse = aiResponse.choices[0].message.content.trim();

      // Limpiar markdown si existe
      if (rawResponse.includes('```json')) {
        const startIdx = rawResponse.indexOf('```json') + 7;
        const endIdx = rawResponse.indexOf('```', startIdx);
        rawResponse = rawResponse
          .substring(startIdx, endIdx !== -1 ? endIdx : rawResponse.length)
          .trim();
      } else if (rawResponse.includes('```')) {
        const startIdx = rawResponse.indexOf('```') + 3;
        const endIdx = rawResponse.indexOf('```', startIdx);
        rawResponse = rawResponse
          .substring(startIdx, endIdx !== -1 ? endIdx : rawResponse.length)
          .trim();
      }

      // Buscar JSON válido
      const jsonMatch = rawResponse.match(/\{.*\}/s);
      if (jsonMatch) {
        rawResponse = jsonMatch[0];
      }

      const transformedContent = JSON.parse(rawResponse);

      // Validar y corregir conteo de caracteres
      const actualLength = transformedContent.text.length;
      transformedContent.character_count = actualLength;

      // Validar límite de caracteres
      if (transformedContent.character_count > LLMAdapter.PLATFORM_LIMITS[platform]) {
        console.warn(
          `Contenido excede límite para ${platform}: ${transformedContent.character_count}`
        );
      }

      console.log(`Contenido transformado exitosamente para ${platform}`);
      return transformedContent;
    } catch (error) {
      if (error instanceof SyntaxError) {
        console.error(`Error parsing JSON response for ${platform}: ${error.message}`);
        throw new Error(`Error parsing AI response for ${platform}`);
      }

      console.error(`Error transformando contenido para ${platform}: ${error.message}`);
      throw new Error(`Error en transformación para ${platform}: ${error.message}`);
    }
  }

  /**
   * Transforma contenido para múltiples plataformas sociales
   * @param {string} heading - Encabezado del contenido
   * @param {string} material - Material a transformar
   * @param {string[]} targetPlatforms - Lista de plataformas objetivo
   * @returns {Promise<Object>} Resultados de transformación
   */
  async transformForMultiplePlatforms(heading, material, targetPlatforms) {
    const outputResults = {};
    const processingErrors = {};

    console.log(`Iniciando transformación para ${targetPlatforms.length} plataformas`);

    for (const platform of targetPlatforms) {
      if (!LLMAdapter.PLATFORM_LIMITS[platform]) {
        console.warn(`Plataforma no soportada: ${platform}`);
        processingErrors[platform] = `Plataforma '${platform}' no está soportada`;
        continue;
      }

      try {
        outputResults[platform] = await this.transformForPlatform(heading, material, platform);
      } catch (error) {
        console.error(`Error transformando para ${platform}: ${error.message}`);
        processingErrors[platform] = error.message;
      }
    }

    // Solo agregar errores si los hay
    if (Object.keys(processingErrors).length > 0) {
      console.error(`Errores en transformación: ${JSON.stringify(processingErrors)}`);
    }

    const successfulTransformations = Object.keys(outputResults).length;
    console.log(
      `Transformación completada. Éxito: ${successfulTransformations}, Errores: ${Object.keys(processingErrors).length}`
    );

    return outputResults;
  }
}

/**
 * Valida que la entrada tenga la estructura correcta
 * @param {Object} data - Datos de entrada
 * @returns {boolean} Resultado de validación
 */
export function validateInputData(data) {
  const requiredFields = ['encabezado', 'material', 'target_platforms'];

  for (const field of requiredFields) {
    if (!(field in data)) {
      console.error(`Campo requerido faltante: ${field}`);
      return false;
    }
  }

  if (!Array.isArray(data.target_platforms)) {
    console.error('target_platforms debe ser una lista');
    return false;
  }

  if (data.target_platforms.length === 0) {
    console.error('target_platforms no puede estar vacía');
    return false;
  }

  return true;
}

/**
 * Procesa contenido para transformación
 * @param {Object} inputData - Datos de entrada
 * @returns {Promise<Object>} Resultados procesados
 */
export async function processContent(inputData) {
  // Validar entrada
  if (!validateInputData(inputData)) {
    throw new Error('Formato de entrada inválido');
  }

  // Obtener clave API
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('Se requiere OPENAI_API_KEY como variable de entorno');
  }

  console.log(`Procesando material: '${inputData.encabezado.substring(0, 50)}...'`);

  // Inicializar transformador
  const adapter = new LLMAdapter(apiKey);

  // Procesar transformación
  const results = await adapter.transformForMultiplePlatforms(
    inputData.encabezado,
    inputData.material,
    inputData.target_platforms
  );

  return results;
}