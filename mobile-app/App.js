import React, { useState, useEffect } from "react";
import { StyleSheet, Text, View, FlatList, TextInput, Button, Alert, TouchableOpacity } from "react-native";
import { io } from "socket.io-client";

const API_URL = "http://localhost:3000"; // Important: Change to local IP if running on physical device
const socket = io(API_URL);

export default function App() {
  const [userId, setUserId] = useState("123456789"); // Mock Telegram ID
  const [meals, setMeals] = useState([]);
  const [newMealName, setNewMealName] = useState("");
  const [newMealCalories, setNewMealCalories] = useState("");

  const fetchMeals = async () => {
    try {
      const res = await fetch(`${API_URL}/api/users/${userId}/meals`);
      const data = await res.json();
      if (data.meals) setMeals(data.meals);
    } catch (err) {
      console.error("Fetch meals error:", err);
    }
  };

  useEffect(() => {
    fetchMeals();

    // Register with Socket.io for Real-time sync (Bonus 2)
    socket.emit("register", userId);

    socket.on("meal_added", (newMeal) => {
      setMeals((prev) => [newMeal, ...prev]);
    });

    socket.on("meal_updated", (updatedMeal) => {
      setMeals((prev) => prev.map((m) => (m.id === updatedMeal.id ? updatedMeal : m)));
    });

    socket.on("meal_deleted", ({ id }) => {
      setMeals((prev) => prev.filter((m) => m.id !== id));
    });

    return () => {
      socket.off("meal_added");
      socket.off("meal_updated");
      socket.off("meal_deleted");
    };
  }, [userId]);

  const handleAddMeal = async () => {
    if (!newMealName || !newMealCalories) return Alert.alert("Error", "Please enter name and calories");
    try {
      await fetch(`${API_URL}/api/meals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          name: newMealName,
          calories: parseInt(newMealCalories, 10),
        }),
      });
      setNewMealName("");
      setNewMealCalories("");
      // Real-time socket will auto-update the list!
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await fetch(`${API_URL}/api/meals/${id}`, { method: "DELETE" });
      // Real-time socket will auto-update!
    } catch (err) {
      console.error(err);
    }
  };

  const renderItem = ({ item }) => (
    <View style={styles.mealCard}>
      <View>
        <Text style={styles.mealName}>{item.name}</Text>
        <Text style={styles.mealCals}>{item.calories} kcal</Text>
      </View>
      <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
        <Text style={styles.deleteText}>Delete</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.header}>CalorAI Sync</Text>
      <Text style={styles.sub}>User ID (Telegram):</Text>
      <TextInput style={styles.input} value={userId} onChangeText={setUserId} />

      <View style={styles.addSection}>
        <TextInput style={styles.input} placeholder="Meal Name" value={newMealName} onChangeText={setNewMealName} />
        <TextInput style={styles.input} placeholder="Calories" keyboardType="numeric" value={newMealCalories} onChangeText={setNewMealCalories} />
        <Button title="Log Meal" onPress={handleAddMeal} />
      </View>

      <FlatList
        data={meals}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#f9f9f9", marginTop: 40 },
  header: { fontSize: 24, fontWeight: "bold", textAlign: "center", marginBottom: 10 },
  sub: { fontSize: 14, color: "#666", marginBottom: 5 },
  input: { backgroundColor: "#fff", padding: 10, borderRadius: 8, borderWidth: 1, borderColor: "#ddd", marginBottom: 10 },
  addSection: { backgroundColor: "#fff", padding: 15, borderRadius: 8, marginBottom: 20 },
  mealCard: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#fff", padding: 15, borderRadius: 8, marginBottom: 10 },
  mealName: { fontSize: 16, fontWeight: "600" },
  mealCals: { fontSize: 14, color: "#888", marginTop: 4 },
  deleteBtn: { backgroundColor: "#ff4d4f", padding: 8, borderRadius: 5 },
  deleteText: { color: "#fff", fontWeight: "bold" },
});
