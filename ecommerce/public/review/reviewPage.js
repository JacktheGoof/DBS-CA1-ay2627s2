const token = localStorage.getItem("token");
const mode = window.location.pathname.split("/")[2];
const reviewId = new URLSearchParams(window.location.search).get("id");
const form = document.getElementById("reviewForm");
const message = document.getElementById("message");
const title = document.getElementById("title");
const product = document.getElementById("product");
const rating = document.getElementById("rating");
const reviewText = document.getElementById("reviewText");
const save = document.getElementById("save");
const reviewApi = "/api/reviews";

async function request(url, method = "GET", data) {
  const response = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Request failed.");
  return result;
}

function showReviews(reviews) {
  const list = document.getElementById("reviews");
  if (reviews.length === 0) message.textContent = "You have no reviews yet.";

  for (const review of reviews) {
    const item = document.createElement("li");
    const text = document.createElement("p");
    text.textContent = `${review.productName} — ${review.rating}/5 — ${review.reviewText}`;
    const date = document.createElement("p");
    date.textContent = `Last updated: ${review.updatedAt}`;
    const update = document.createElement("a");
    update.href = `/review/update/?id=${review.id}`;
    update.textContent = "Update";
    const remove = document.createElement("a");
    remove.href = `/review/delete/?id=${review.id}`;
    remove.textContent = "Delete";
    item.append(text, date, update, " | ", remove);
    list.append(item);
  }
}

async function loadPage() {
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  if (mode === "create") {
    title.textContent = "Write a Review";
    const result = await request("/api/product/retrieve/all");
    product.add(new Option("Choose a product", ""));
    for (const item of result.products) product.add(new Option(item.name, item.id));
    const selected = localStorage.getItem("selectedProductId");
    if (selected) product.value = selected;
  } else {
    const result = await request(reviewApi);
    if (mode === "retrieve") {
      title.textContent = "My Reviews";
      showReviews(result.reviews);
      return;
    }

    const review = result.reviews.find(item => String(item.id) === reviewId);
    if (!review) throw new Error("Review not found for this member.");
    document.getElementById("productField").hidden = true;
    product.disabled = true;
    rating.value = review.rating;
    reviewText.value = review.reviewText;
    title.textContent = `${mode === "delete" ? "Delete" : "Update"} review for ${review.productName}`;

    if (mode === "delete") {
      document.getElementById("reviewFields").hidden = true;
      rating.disabled = true;
      reviewText.disabled = true;
      save.textContent = "Confirm deletion";
      message.textContent = review.reviewText;
    }
  }
  form.hidden = false;
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  save.disabled = true;

  try {
    const data = { rating: Number(rating.value), reviewText: reviewText.value };
    const reviewUrl = `${reviewApi}/${encodeURIComponent(reviewId)}`;

    if (mode === "create") {
      await request(reviewApi, "POST", { ...data, productId: Number(product.value) });
      localStorage.removeItem("selectedProductId");
      localStorage.removeItem("selectedProductName");
    } else if (mode === "update") {
      await request(reviewUrl, "PUT", data);
    } else {
      await request(reviewUrl, "DELETE");
    }

    window.location.href = "/review/retrieve/all/";
  } catch (error) {
    message.textContent = error.message;
    save.disabled = false;
  }
});

loadPage().catch(error => { message.textContent = error.message; });