# TAM analysis: PU and PEOU -> Intention to Use
# Data: cm8mw47pm0053la08yorf74vlanalyticsuncoded31032025.csv (163 raw responses, 151 complete on all 12 items)
# Put this script and the CSV in the same folder, then run it in RStudio.

pkgs <- c("psych", "car", "ggplot2", "corrplot", "dplyr", "tidyr")
new  <- pkgs[!(pkgs %in% rownames(installed.packages()))]
if (length(new)) install.packages(new)
invisible(lapply(pkgs, library, character.only = TRUE))

dat <- read.csv("cm8mw47pm0053la08yorf74vlanalyticsuncoded31032025.csv",
                check.names = FALSE, stringsAsFactors = FALSE)

# Items are found by their question number so long column names do not matter
pick <- function(prefixes) sapply(prefixes, function(p) which(startsWith(names(dat), p))[1])
pu_cols   <- pick(c("4.1.", "4.2.", "4.3.", "4.4."))
peou_cols <- pick(c("5.1.", "5.2.", "5.3.", "5.4."))
iu_cols   <- pick(c("6.1.", "6.2.", "6.3.", "6.4."))

lik <- c("Strongly Disagree" = 1, "Disagree" = 2, "Neutral" = 3, "Agree" = 4, "Strongly Agree" = 5)
recode <- function(cols) {
  as.data.frame(lapply(dat[, cols], function(x) unname(lik[trimws(x)])))
}
PU_items   <- recode(pu_cols);   names(PU_items)   <- paste0("PU", 1:4)
PEOU_items <- recode(peou_cols); names(PEOU_items) <- paste0("PEOU", 1:4)
IU_items   <- recode(iu_cols);   names(IU_items)   <- paste0("IU", 1:4)

items <- cbind(PU_items, PEOU_items, IU_items)
keep  <- complete.cases(items)               # listwise deletion, as in SPSS
cat("Raw responses:", nrow(dat), "| complete cases used:", sum(keep), "\n")
items <- items[keep, ]
d <- data.frame(
  PU   = rowMeans(items[, 1:4]),
  PEOU = rowMeans(items[, 5:8]),
  IU   = rowMeans(items[, 9:12])
)

# 1. Reliability (Table 4.1)
rel <- data.frame(
  Construct = c("PU", "PEOU", "IU"),
  Alpha = c(psych::alpha(items[, 1:4])$total$raw_alpha,
            psych::alpha(items[, 5:8])$total$raw_alpha,
            psych::alpha(items[, 9:12])$total$raw_alpha)
)
print(rel, digits = 3)

# 2. Descriptives (Table 4.2)
print(psych::describe(d)[, c("n", "min", "max", "mean", "sd", "kurtosis")], digits = 3)

# 3. Correlations (Table 4.3)
print(round(cor(d[, c("IU", "PU", "PEOU")]), 3))

# 4. Multiple regression (Table 4.4)
m <- lm(IU ~ PU + PEOU, data = d)
print(summary(m))
print(car::vif(m))
d_std <- as.data.frame(scale(d))
print(round(coef(lm(IU ~ PU + PEOU, data = d_std)), 3))   # standardised betas

# 5. Figures
dir.create("figures", showWarnings = FALSE)

long <- tidyr::pivot_longer(d, everything(), names_to = "Variable", values_to = "Score")
p1 <- ggplot(long, aes(Score)) +
  geom_histogram(binwidth = 0.25, fill = "#4472C4", colour = "white") +
  facet_wrap(~Variable, ncol = 1) +
  labs(title = "Figure 4.1: Distribution of key variables", x = "Mean score (1-5)", y = "Respondents") +
  theme_minimal()
ggsave("figures/Figure_4_1_distributions.png", p1, width = 7, height = 8, dpi = 300)

png("figures/Figure_4_2_scatterplot_matrix.png", width = 2000, height = 2000, res = 300)
pairs(d[, c("PU", "PEOU", "IU")], panel = panel.smooth, main = "Figure 4.2: Scatterplot matrix")
dev.off()

b <- data.frame(Predictor = c("PU", "PEOU"), Beta = coef(lm(IU ~ PU + PEOU, data = d_std))[2:3])
p3 <- ggplot(b, aes(Predictor, Beta, fill = Predictor)) +
  geom_col(width = 0.5, show.legend = FALSE) +
  geom_text(aes(label = round(Beta, 3)), vjust = -0.4) +
  labs(title = "Figure 4.3: Standardised regression coefficients (DV = IU)", y = "Beta", x = NULL) +
  theme_minimal()
ggsave("figures/Figure_4_3_betas.png", p3, width = 6, height = 5, dpi = 300)
