import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput } from 'react-native';

import { validar, type CampoDef, type Valor } from '../lib/modelo';
import { hoyISO } from '../lib/format';
import { colores } from '../theme';

export function Boton({ titulo, onPress }: { titulo: string; onPress: () => void }) {
  return (
    <Pressable style={estilos.boton} onPress={onPress} accessibilityRole="button">
      <Text style={estilos.textoBoton}>{titulo}</Text>
    </Pressable>
  );
}

type Props = { campos: CampoDef[]; boton: string; onGuardar: (valores: Valor[]) => Promise<void> };

export function Formulario({ campos, boton, onGuardar }: Props) {
  const [textos, setTextos] = useState<string[]>([]);
  const [error, setError] = useState('');

  const guardar = async () => {
    const resultado = validar(campos, textos, hoyISO());
    if ('error' in resultado) return setError(resultado.error);
    try {
      await onGuardar(resultado.valores);
      setTextos([]);
      setError('');
    } catch {
      setError('No se pudo guardar. Revisa que el dato no esté repetido o fuera de rango.');
    }
  };

  return (
    <>
      {campos.map((campo, i) => (
        <TextInput
          key={campo.etiqueta}
          style={estilos.campo}
          placeholder={campo.etiqueta}
          placeholderTextColor={colores.textoSuave}
          keyboardType={campo.tipo.startsWith('positivo') || campo.tipo === 'numero' ? 'decimal-pad' : 'default'}
          value={textos[i] ?? ''}
          onChangeText={(texto) => setTextos((antes) => campos.map((_, j) => (j === i ? texto : (antes[j] ?? ''))))}
        />
      ))}
      {error !== '' && <Text style={estilos.error}>{error}</Text>}
      <Boton titulo={boton} onPress={guardar} />
    </>
  );
}

const estilos = StyleSheet.create({
  campo: { backgroundColor: colores.blanco, borderColor: colores.borde, borderWidth: 1, borderRadius: 12, padding: 14, color: colores.texto },
  boton: { backgroundColor: colores.secundario, borderRadius: 12, padding: 14, alignItems: 'center' },
  textoBoton: { color: colores.blanco, fontWeight: '700' },
  error: { color: '#b91c1c' },
});
