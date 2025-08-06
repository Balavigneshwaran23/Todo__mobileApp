import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Modal,
  Portal,
  Text,
  Button,
  RadioButton,
  Divider,
  Surface,
  useTheme,
} from 'react-native-paper';

export default function FilterModal({
  visible,
  onDismiss,
  currentFilter,
  onApplyFilter,
  onClearFilter,
}) {
  const theme = useTheme();
  const [tempFilter, setTempFilter] = useState(currentFilter);

  const handleApply = () => {
    onApplyFilter(tempFilter);
    onDismiss();
  };

  const handleClear = () => {
    const clearedFilter = {
      completed: null,
      priority: null,
      category: null,
      dueDate: null,
    };
    setTempFilter(clearedFilter);
    onClearFilter();
    onDismiss();
  };

  // const handleReset = () => {
  //   setTempFilter(currentFilter);
  // };

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={[
          styles.modal,
          { backgroundColor: theme.colors.surface }
        ]}
      >
        <Surface style={styles.container} elevation={0}>
          <View style={styles.header}>
            <Text variant="headlineSmall" style={{ color: theme.colors.onSurface }}>
              Filter Tasks
            </Text>
          </View>

          <ScrollView style={styles.content}>
            {/* Completion Status */}
            <View style={styles.section}>
              <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                Status
              </Text>
              <RadioButton.Group
                onValueChange={(value) => setTempFilter({ ...tempFilter, completed: value === 'all' ? null : value === 'true' })}
                value={tempFilter.completed === null ? 'all' : tempFilter.completed.toString()}
              >
                <RadioButton.Item
                  label="All Tasks"
                  value="all"
                  labelStyle={{ color: theme.colors.onSurface }}
                />
                <RadioButton.Item
                  label="Completed"
                  value="true"
                  labelStyle={{ color: theme.colors.onSurface }}
                />
                <RadioButton.Item
                  label="Pending"
                  value="false"
                  labelStyle={{ color: theme.colors.onSurface }}
                />
              </RadioButton.Group>
            </View>

            <Divider style={styles.divider} />

            {/* Priority */}
            <View style={styles.section}>
              <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                Priority
              </Text>
              <RadioButton.Group
                onValueChange={(value) => setTempFilter({ ...tempFilter, priority: value === 'all' ? null : value })}
                value={tempFilter.priority || 'all'}
              >
                <RadioButton.Item
                  label="All Priorities"
                  value="all"
                  labelStyle={{ color: theme.colors.onSurface }}
                />
                <RadioButton.Item
                  label="High Priority"
                  value="high"
                  labelStyle={{ color: theme.colors.priority?.high || theme.colors.error }}
                />
                <RadioButton.Item
                  label="Medium Priority"
                  value="medium"
                  labelStyle={{ color: theme.colors.priority?.medium || theme.colors.warning }}
                />
                <RadioButton.Item
                  label="Low Priority"
                  value="low"
                  labelStyle={{ color: theme.colors.priority?.low || theme.colors.success }}
                />
              </RadioButton.Group>
            </View>

            <Divider style={styles.divider} />

            {/* Category */}
            <View style={styles.section}>
              <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                Category
              </Text>
              <RadioButton.Group
                onValueChange={(value) => setTempFilter({ ...tempFilter, category: value === 'all' ? null : value })}
                value={tempFilter.category || 'all'}
              >
                <RadioButton.Item
                  label="All Categories"
                  value="all"
                  labelStyle={{ color: theme.colors.onSurface }}
                />
                <RadioButton.Item
                  label="Personal"
                  value="personal"
                  labelStyle={{ color: theme.colors.category?.personal || theme.colors.onSurface }}
                />
                <RadioButton.Item
                  label="Work"
                  value="work"
                  labelStyle={{ color: theme.colors.category?.work || theme.colors.onSurface }}
                />
                <RadioButton.Item
                  label="Shopping"
                  value="shopping"
                  labelStyle={{ color: theme.colors.category?.shopping || theme.colors.onSurface }}
                />
                <RadioButton.Item
                  label="Health"
                  value="health"
                  labelStyle={{ color: theme.colors.category?.health || theme.colors.onSurface }}
                />
                <RadioButton.Item
                  label="Education"
                  value="education"
                  labelStyle={{ color: theme.colors.category?.education || theme.colors.onSurface }}
                />
                <RadioButton.Item
                  label="Travel"
                  value="travel"
                  labelStyle={{ color: theme.colors.category?.travel || theme.colors.onSurface }}
                />
                <RadioButton.Item
                  label="Other"
                  value="other"
                  labelStyle={{ color: theme.colors.category?.other || theme.colors.onSurface }}
                />
              </RadioButton.Group>
            </View>

            <Divider style={styles.divider} />

            {/* Due Date */}
            <View style={styles.section}>
              <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                Due Date
              </Text>
              <RadioButton.Group
                onValueChange={(value) => setTempFilter({ ...tempFilter, dueDate: value === 'all' ? null : value })}
                value={tempFilter.dueDate || 'all'}
              >
                <RadioButton.Item
                  label="All Dates"
                  value="all"
                  labelStyle={{ color: theme.colors.onSurface }}
                />
                <RadioButton.Item
                  label="Overdue"
                  value="overdue"
                  labelStyle={{ color: theme.colors.error }}
                />
                <RadioButton.Item
                  label="Due Today"
                  value="today"
                  labelStyle={{ color: theme.colors.warning }}
                />
                <RadioButton.Item
                  label="Due Tomorrow"
                  value="tomorrow"
                  labelStyle={{ color: theme.colors.onSurface }}
                />
                <RadioButton.Item
                  label="This Week"
                  value="week"
                  labelStyle={{ color: theme.colors.onSurface }}
                />
              </RadioButton.Group>
            </View>
          </ScrollView>

          <View style={styles.actions}>
            <Button
              mode="outlined"
              onPress={handleClear}
              style={styles.actionButton}
            >
              Clear All
            </Button>
            {/* <Button
              mode="text"
              onPress={handleReset}
              style={styles.actionButton}
            >
              Reset
            </Button> */}
            <Button
              mode="contained"
              onPress={handleApply}
              style={styles.actionButton}
            >
              Apply
            </Button>
          </View>
        </Surface>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modal: {
    margin: 20,
    borderRadius: 16,
    maxHeight: '80%',
  },
  container: {
    borderRadius: 16,
  },
  header: {
    padding: 24,
    paddingBottom: 16,
  },
  content: {
    paddingHorizontal: 24,
    maxHeight: 400,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontWeight: '600',
    marginBottom: 8,
  },
  divider: {
    marginVertical: 16,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 24,
    paddingTop: 16,
  },
  actionButton: {
    marginLeft: 8,
  },
});
