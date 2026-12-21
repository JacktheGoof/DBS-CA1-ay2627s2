const discussionToken = localStorage.getItem("token");
const discussionMember = Number(localStorage.getItem("memberId"));
const discussionUsername = localStorage.getItem("username");

function makeElement(tag, text) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
}

async function commentRequest(url, method = "GET", data) {
  const response = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${discussionToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Request failed.");
  return result;
}

function makeCommentForm(reviewId, parentId, label, refresh, message) {
  const form = makeElement("form");
  const text = makeElement("textarea");
  text.rows = 2;
  text.required = true;
  text.setAttribute("aria-label", label);
  const button = makeElement("button", label);
  button.type = "submit";
  form.append(text, button);

  form.addEventListener("submit", async event => {
    event.preventDefault();
    button.disabled = true;
    try {
      await commentRequest("/api/comments", "POST", { reviewId, parentId, commentText: text.value });
      await refresh();
      message.textContent = parentId ? "Reply posted." : "Comment posted.";
    } catch (error) {
      message.textContent = error.message;
      button.disabled = false;
    }
  });

  return form;
}

async function showComments(review, thread, message) {
  const { comments } = await commentRequest(`/api/comments/review/${review.id}`);
  const root = makeElement("ul");
  const replyLists = {};
  const refresh = () => showComments(review, thread, message);
  const isReviewAuthor = review.memberUsername === discussionUsername;
  thread.replaceChildren();

  for (const comment of comments) {
    const item = makeElement("li");
    const replies = makeElement("ul");

    if (comment.isDeleted) {
      item.append(makeElement("em", "Comment deleted"));
    } else {
      item.append(makeElement("strong", comment.username), makeElement("p", comment.commentText));

      if (!isReviewAuthor || comment.memberId !== discussionMember) {
        const details = makeElement("details");
        details.append(makeElement("summary", "Reply"),
          makeCommentForm(review.id, comment.id, "Post reply", refresh, message));
        item.append(details);
      }

      if (comment.memberId === discussionMember) {
        const remove = makeElement("button", "Delete comment");
        remove.type = "button";
        remove.addEventListener("click", async () => {
          remove.disabled = true;
          try {
            await commentRequest(`/api/comments/${comment.id}`, "DELETE");
            await refresh();
            message.textContent = "Comment deleted.";
          } catch (error) {
            message.textContent = error.message;
            remove.disabled = false;
          }
        });
        item.append(remove);
      }
    }

    item.append(replies);
    const parentList = replyLists[comment.parentId] || root;
    parentList.append(item);
    replyLists[comment.id] = replies;
  }

  thread.append(comments.length ? root : makeElement("p", "No comments yet."));
  if (!isReviewAuthor) {
    thread.append(makeCommentForm(review.id, null, "Post comment", refresh, message));
  }
}

async function loadProductDiscussion(productId) {
  const page = document.getElementById("productDiscussion");
  document.getElementById("productListing").hidden = true;
  page.hidden = false;

  try {
    const { product, reviews } = await commentRequest(`/api/product/retrieve/${encodeURIComponent(productId)}`);
    const back = makeElement("a", "Back to products");
    back.href = "/product/retrieve/";
    page.append(back, makeElement("h1", product.name), makeElement("p", product.description),
      makeElement("h2", "Reviews"));

    if (reviews.length === 0) page.append(makeElement("p", "No reviews yet."));

    for (const review of reviews) {
      const card = makeElement("article");
      const message = makeElement("p");
      message.setAttribute("role", "status");
      const thread = makeElement("div");
      card.append(makeElement("h3", `${review.memberUsername} · ${review.rating}/5`),
        makeElement("p", review.reviewText), makeElement("h4", "Comments"), message, thread);
      page.append(card);

      try {
        await showComments(review, thread, message);
      } catch (error) {
        message.textContent = error.message;
      }
    }
  } catch (error) {
    page.textContent = error.message;
  }
}