
import { Task, TaskType, TaskStatus } from '../types';

/**
 * Υπολογίζει την επόμενη ημερομηνία εκτέλεσης μιας εργασίας.
 * Για επαναλαμβανόμενες, βασίζεται στην τελευταία εκτέλεση και το διάστημα.
 */
export const calculateNextExecution = (task: Task): string | undefined => {
  if (task.type === TaskType.ONE_TIME) {
    return task.deadline;
  }
  if (task.type === TaskType.REPEATING && task.lastExecution && task.intervalDays) {
    const lastDate = new Date(task.lastExecution);
    const nextDate = new Date(lastDate);
    nextDate.setDate(lastDate.getDate() + task.intervalDays);
    return nextDate.toISOString().split('T')[0];
  }
  return undefined;
};

/**
 * Επιστρέφει μια λίστα εργασιών που περιλαμβάνει μελλοντικές εμφανίσεις των επαναλαμβανόμενων εργασιών
 * για ένα συγκεκριμένο εύρος ημερομηνιών (χρήσιμο για το Ημερολόγιο).
 */
export const getProjectedTasks = (tasks: Task[], startDate: Date, endDate: Date): Task[] => {
  const projected: Task[] = [];
  
  tasks.forEach(task => {
    if (task.type === TaskType.ONE_TIME) {
      if (task.deadline) {
        const d = new Date(task.deadline);
        if (d >= startDate && d <= endDate) {
          projected.push({ ...task, nextExecution: task.deadline });
        }
      }
    } else if (task.type === TaskType.REPEATING && task.intervalDays && task.lastExecution) {
      // Ξεκινάμε από την τελευταία εκτέλεση και προσθέτουμε διαστήματα μέχρι να ξεπεράσουμε το endDate
      let current = new Date(task.lastExecution);
      const interval = task.intervalDays;
      
      // Πρώτη μελλοντική εμφάνιση
      current.setDate(current.getDate() + interval);
      
      // Προβολή μέχρι 1 χρόνο μπροστά ή μέχρι το endDate
      const limit = new Date(endDate);
      let safetyCount = 0;
      
      while (current <= limit && safetyCount < 50) {
        if (current >= startDate) {
          const dateStr = current.toISOString().split('T')[0];
          projected.push({ 
            ...task, 
            id: `${task.id}-proj-${dateStr}`, // Μοναδικό ID για το UI
            nextExecution: dateStr 
          });
        }
        current.setDate(current.getDate() + interval);
        safetyCount++;
      }
    }
  });
  
  return projected;
};

export const getUrgencyScore = (task: Task): number => {
  const next = calculateNextExecution(task);
  if (!next) return 9999;
  const today = new Date();
  const target = new Date(next);
  const diffTime = target.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (task.status === TaskStatus.COMPLETED) return 1000 + diffDays;
  return diffDays;
};

export const formatTasks = (tasks: Task[]): Task[] => {
  return tasks.map(t => ({
    ...t,
    nextExecution: calculateNextExecution(t)
  })).sort((a, b) => getUrgencyScore(a) - getUrgencyScore(b));
};

/**
 * Μετατρέπει μια ημερομηνία YYYY-MM-DD σε DD-MM-YYYY για την προβολή.
 */
export const displayDate = (dateStr?: string): string => {
  if (!dateStr || dateStr === '') return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  return `${d}-${m}-${y}`;
};

/**
 * Μετατρέπει μια ημερομηνία DD-MM-YYYY σε YYYY-MM-DD για αποθήκευση.
 */
export const parseDate = (dateStr?: string): string => {
  if (!dateStr || dateStr === '') return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [d, m, y] = parts;
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
};

/**
 * Ελέγχει αν μια συμβολοσειρά είναι έγκυρη ημερομηνία στη μορφή DD-MM-YYYY.
 */
export const isValidDate = (dateStr: string): boolean => {
  const regex = /^\d{1,2}-\d{1,2}-\d{4}$/;
  if (!regex.test(dateStr)) return false;
  const parts = dateStr.split('-');
  const d = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const y = parseInt(parts[2], 10);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  return true;
};
