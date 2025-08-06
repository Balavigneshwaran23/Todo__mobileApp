import React from 'react';
import { Platform, View } from 'react-native';
import { Modal, Portal, Button, Surface, useTheme } from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function DatePickerModal({ 
  isVisible, 
  mode = 'date', 
  onConfirm, 
  onCancel,
  maximumDate,
  minimumDate,
  value = new Date()
}) {
  const theme = useTheme();
  const [selectedDate, setSelectedDate] = React.useState(value);

  const onChange = (event, date) => {
    if (Platform.OS === 'android') {
      if (event.type === 'set' && date) {
        onConfirm(date);
      } else {
        onCancel();
      }
    } else {
      if (date) {
        setSelectedDate(date);
      }
    }
  };

  const handleConfirm = () => {
    onConfirm(selectedDate);
  };

  if (Platform.OS === 'android') {
    return isVisible ? (
      <DateTimePicker
        value={selectedDate}
        mode={mode}
        is24Hour={false}
        display="default"
        onChange={onChange}
        maximumDate={maximumDate}
        minimumDate={minimumDate}
      />
    ) : null;
  }

  return (
    <Portal>
      <Modal 
        visible={isVisible} 
        onDismiss={onCancel}
        contentContainerStyle={{
          backgroundColor: theme.colors.surface,
          margin: 20,
          borderRadius: 8,
          padding: 20,
        }}
      >
        <Surface style={{ borderRadius: 8, overflow: 'hidden' }}>
          <DateTimePicker
            value={selectedDate}
            mode={mode}
            is24Hour={false}
            display="spinner"
            onChange={onChange}
            maximumDate={maximumDate}
            minimumDate={minimumDate}
            style={{
              backgroundColor: theme.colors.surface,
            }}
          />
          
          <View style={{ 
            flexDirection: 'row', 
            justifyContent: 'space-around', 
            marginTop: 16 
          }}>
            <Button mode="outlined" onPress={onCancel}>
              Cancel
            </Button>
            <Button mode="contained" onPress={handleConfirm}>
              Confirm
            </Button>
          </View>
        </Surface>
      </Modal>
    </Portal>
  );
}
