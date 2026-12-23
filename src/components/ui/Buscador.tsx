import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { neutros, sombra } from '../../ui/tokens';
import { TextInput } from '../Texto';

type Props = { valor: string; onCambiar: (texto: string) => void; placeholder?: string };

/** Campo de búsqueda en píldora con lupa y botón para borrar. */
export function Buscador({ valor, onCambiar, placeholder = 'Buscar' }: Props) {
  return (
    <View className="flex-row items-center bg-white rounded-pildora px-[16px] h-[50px]" style={estilos.caja}>
      <Ionicons name="search" size={20} color={neutros.gris} />
      <TextInput
        value={valor}
        onChangeText={onCambiar}
        placeholder={placeholder}
        placeholderTextColor={neutros.gris}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        className="flex-1 ml-[8px] text-[15px] text-tinta py-0 min-w-[0px]"
      />
      {valor ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda" onPress={() => onCambiar('')} hitSlop={10}>
          <Ionicons name="close-circle" size={20} color={neutros.gris} />
        </Pressable>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { ...sombra },
});
