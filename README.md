"# papertrail_globeia" 


### Priority Recommendation Approach
The application ranks open orders using a simple rule-based priority score. Late orders receive 100 points, orders due today receive 70, orders due in one working day receive 50, and orders due in two working days receive 30. An additional 20 points are given when the customer's requested delivery date is within two working days.

Delivered orders are excluded because no further operational work is required. On-hold orders are shown separately as blocked because staff cannot currently progress them.

The application sorts actionable orders by descending priority score and uses the oldest received date as a tie-breaker. It displays the top 10 recommendations along with the reasons behind each score.

**Where it could pick badly:** An order with a high score might require very little work, while another lower-scored order might take several hours and have a more serious consequence if delayed.

**What I would ask before improving it:** How much time does each order typically require, and are there customers or document types that should receive special priority?