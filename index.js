#!/usr/bin/env node

import fs from 'fs/promises';
import readline from 'readline';
import chalk from 'chalk';
import { processContent } from './services/llmAdapter.js';

/**
 * Permite entrada interactiva de datos
 * @returns {Promise<Object>} Datos de entrada recolectados
 */
async function interactiveInput() {
  console.log(chalk.cyan('='.repeat(60)));
  console.log(chalk.cyan.bold('🚀 MOTOR DE TRANSFORMACIÓN DIGITAL - ENTRADA INTERACTIVA'));
  console.log(chalk.cyan('='.repeat(60)));

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const question = (prompt) =>
    new Promise((resolve) => {
      rl.question(prompt, resolve);
    });

  try {
    // Solicitar encabezado
    const encabezado = (await question(chalk.yellow('\n📌 Ingresa el encabezado del material:\n> '))).trim();

    // Solicitar material
    console.log(chalk.yellow('\n📄 Ingresa el material completo (presiona Enter en línea vacía para terminar):'));
    const materialLines = [];
  
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const line = await question('> ');
      if (line.trim() === '') {
        break;
      }
      materialLines.push(line);
    }    const material = materialLines.join('\n').trim();

    // Solicitar plataformas sociales
    const plataformasDisponibles = ['facebook', 'instagram', 'linkedin', 'tiktok', 'whatsapp'];
    console.log(chalk.blue('\n🌐 SELECCIÓN DE PLATAFORMAS DIGITALES'));
    console.log(chalk.blue('-'.repeat(40)));
    console.log('Plataformas disponibles:');
    
    plataformasDisponibles.forEach((plataforma, i) => {
      console.log(`  ${i + 1}. ${plataforma.charAt(0).toUpperCase() + plataforma.slice(1)}`);
    });

    console.log('\nOpciones de selección:');
    console.log('  • Ingresa números separados por comas (ej: 1,3,5)');
    console.log('  • Ingresa nombres separados por comas (ej: facebook,instagram)');
    console.log('  • Presiona \'a\' o Enter para seleccionar TODAS');
    console.log('  • Presiona \'q\' para salir');

    let targetPlatforms = [];
  
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const seleccion = (await question('\n> ')).trim().toLowerCase();      if (['q', 'quit', 'salir'].includes(seleccion)) {
        console.log(chalk.yellow('👋 Operación cancelada'));
        process.exit(0);
      }

      if (['a', 'all', 'todas', ''].includes(seleccion)) {
        targetPlatforms = [...plataformasDisponibles];
        console.log(
          chalk.green(`✅ Seleccionadas TODAS las plataformas: ${targetPlatforms.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(', ')}`)
        );
        break;
      }

      // Intentar parsear como números
      if (seleccion.includes(',') || /^\d+$/.test(seleccion)) {
        try {
          const numeros = seleccion.split(',').map(num => parseInt(num.trim()));
          targetPlatforms = [];
          let hasError = false;
          
          for (const num of numeros) {
            if (num >= 1 && num <= plataformasDisponibles.length) {
              targetPlatforms.push(plataformasDisponibles[num - 1]);
            } else {
              console.log(chalk.red(`❌ Número ${num} no válido (debe ser entre 1 y ${plataformasDisponibles.length})`));
              hasError = true;
              break;
            }
          }

          if (!hasError && targetPlatforms.length > 0) {
            // Eliminar duplicados
            targetPlatforms = [...new Set(targetPlatforms)];
            console.log(
              chalk.green(`✅ Seleccionadas: ${targetPlatforms.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(', ')}`)
            );
            break;
          }

          if (!hasError) {
            console.log(chalk.red('🔄 Intenta de nuevo...'));
            continue;
          }
        } catch (error) {
          // Continuar al parseo de nombres
        }
      }

      // Intentar parsear como nombres de plataformas
      const nombres = seleccion.split(',').map(nombre => nombre.trim().toLowerCase());
      targetPlatforms = [];
      const nombresInvalidos = [];

      for (const nombre of nombres) {
        if (plataformasDisponibles.includes(nombre)) {
          targetPlatforms.push(nombre);
        } else {
          nombresInvalidos.push(nombre);
        }
      }

      if (nombresInvalidos.length > 0) {
        console.log(chalk.red(`❌ Plataformas no válidas: ${nombresInvalidos.join(', ')}`));
        console.log(chalk.red(`   Plataformas válidas: ${plataformasDisponibles.join(', ')}`));
        continue;
      }

      if (targetPlatforms.length > 0) {
        // Eliminar duplicados
        targetPlatforms = [...new Set(targetPlatforms)];
        console.log(
          chalk.green(`✅ Seleccionadas: ${targetPlatforms.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(', ')}`)
        );
        break;
      } else {
        console.log(chalk.red('❌ No se seleccionaron plataformas válidas. Intenta de nuevo.'));
        console.log(chalk.red('   Ejemplo: facebook,instagram o 1,2,3 o \'a\' para todas'));
      }
    }

    return {
      encabezado,
      material,
      target_platforms: targetPlatforms,
    };
  } finally {
    rl.close();
  }
}

/**
 * Función principal
 */
async function main() {
  try {
    // Verificar API key
    if (!process.env.OPENAI_API_KEY) {
      console.log(chalk.red('❌ OPENAI_API_KEY no configurada'));
      console.log(chalk.yellow('   Configura tu token API en el archivo .env'));
      process.exit(1);
    }

    // Entrada interactiva de datos
    const inputData = await interactiveInput();

    console.log(chalk.blue('\n🔄 Procesando transformación...'));

    // Procesar contenido
    const results = await processContent(inputData);

    // Mostrar resultados
    console.log(chalk.cyan('\n' + '='.repeat(60)));
    console.log(chalk.cyan.bold('✅ TRANSFORMACIÓN COMPLETADA'));
    console.log(chalk.cyan('='.repeat(60)));
    console.log(JSON.stringify(results, null, 2));

    // Preguntar si desea guardar
    const rl2 = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const shouldSave = await new Promise((resolve) => {
      rl2.question(chalk.yellow('\n💾 ¿Deseas guardar la transformación en un archivo? (s/N): '), resolve);
    });

    rl2.close();

    if (['s', 'si', 'sí', 'yes', 'y'].includes(shouldSave.trim().toLowerCase())) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0] + '_' + 
                       new Date().toTimeString().split(' ')[0].replace(/:/g, '');
      const filename = `transformacion_digital_${timestamp}.json`;

      await fs.writeFile(filename, JSON.stringify(results, null, 2), 'utf-8');

      console.log(chalk.green(`✅ Transformación guardada en: ${filename}`));
    } else {
      console.log(chalk.blue('📋 Resultados mostrados únicamente en pantalla'));
    }
  } catch (error) {
    if (error.message.includes('SIGINT')) {
      console.log(chalk.yellow('\n\n👋 Operación cancelada por el usuario'));
      process.exit(0);
    }
    
    console.error(chalk.red(`\n❌ Error: ${error.message}`));
    process.exit(1);
  }
}

// Manejar Ctrl+C gracefully
process.on('SIGINT', () => {
  console.log(chalk.yellow('\n\n👋 Operación cancelada por el usuario'));
  process.exit(0);
});

// Ejecutar main cuando el archivo es llamado directamente
main();