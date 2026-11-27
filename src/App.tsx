import TrafficLight from "src/components/TrafficLight";
import styles from "./App.module.css";

/** Root component of the app */
export default function App() {
  return (
    <main className={styles.app}>
      <h1>Vermell Groc Vert</h1>
      <TrafficLight />
    </main>
  );
}
