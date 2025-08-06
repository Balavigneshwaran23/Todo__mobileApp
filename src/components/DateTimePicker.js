import React, { useState } from 'react';
import { Platform } from 'react-native';
import { Button, Surface, Text, useTheme } from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';
import { formatDateTime } from '../utils/dateUtils';

export default function CustomDateTimePicker({ 
  date, 
  onDateChange, 
  mode = 'datetime', 
  label = 'Select Date',
  minimumDate,
  style 
}) {
  const theme = useTheme();
  const [show, setShow] = useState(false);
  const [currentMode, setCurrentMode] = useState('date');

  const showDatePicker = () => {
    setCurrentMode('date');
    setShow(true);
  };

  const showTimePicker = () => {
    setCurrentMode('time');
    setShow(true);
  };

  const onChange = (event, selectedDate) => {
    if (Platform.OS === 'android') {
      setShow(false);
    }
    
    if (selectedDate) {
      onDateChange(selectedDate);
    }
  };

  const formatDisplayDate = (date) => {
    if (!date) return 'Not set';
    
    if (mode === 'date') {
      return formatDateTime(date, 'MMM DD, YYYY');
    } else if (mode === 'time') {
      return formatDateTime(date, 'hh:mm A');
    } else {
      return formatDateTime(date, 'MMM DD, YYYY hh:mm A');
    }
  };

  return (
    <Surface style={[{ padding: 16, borderRadius: 8, marginVertical: 8 }, style]} elevation={1}>
      <Text variant="labelMedium" style={{ marginBottom: 8, color: theme.colors.onSurfaceVariant }}>
        {label}
      </Text>
      
      <Text variant="bodyLarge" style={{ marginBottom: 12, color: theme.colors.onSurface }}>
        {formatDisplayDate(date)}
      </Text>

      {mode === 'datetime' ? (
        <>
          <Button
            mode="outlined"
            onPress={showDatePicker}
            style={{ marginBottom: 8 }}
            icon="calendar"
          >
            Change Date
          </Button>
          <Button
            mode="outlined"
            onPress={showTimePicker}
            icon="clock-outline"
          >
            Change Time
          </Button>
        </>
      ) : (
        <Button
          mode="outlined"
          onPress={() => setShow(true)}
          icon={mode === 'date' ? 'calendar' : 'clock-outline'}
        >
          Change {mode === 'date' ? 'Date' : 'Time'}
        </Button>
      )}

      {show && (
        <DateTimePicker
          value={date || new Date()}
          mode={currentMode}
          is24Hour={false}
          display="default"
          onChange={onChange}
          minimumDate={minimumDate}
        />
      )}
    </Surface>
  );
}
